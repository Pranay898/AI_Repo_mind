package com.repomind.service;

import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import javax.sql.DataSource;
import java.sql.Connection;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Hybrid Vector RAG Service backed by Neon PostgreSQL pgvector (when on PostgreSQL)
 * with automatic in-memory cosine similarity fallback (for H2 dev/test environments).
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class VectorRagService {

    private static final int EMBEDDING_DIM = 768;
    private static final int MAX_FILES_TO_INDEX = 35;
    private static final int MAX_CHUNKS_PER_REPO = 60;

    private final JdbcTemplate jdbcTemplate;
    private final DataSource dataSource;
    private final CodeChunker codeChunker;
    private final GeminiAIService geminiService;

    private volatile boolean pgVectorReady = false;

    // Fallback in-memory vector store for H2 or when pgvector extension is unavailable
    private final Map<String, List<InMemoryChunk>> memoryStore = new ConcurrentHashMap<>();

    public record RetrievedChunk(String filePath, int chunkIndex, String content, double score) {}

    private record InMemoryChunk(String filePath, int chunkIndex, String content, float[] embedding) {}

    @PostConstruct
    public void initPgVector() {
        try (Connection conn = dataSource.getConnection()) {
            String product = conn.getMetaData().getDatabaseProductName();
            if (product == null || !product.toLowerCase().contains("postgresql")) {
                log.info("Database '{}' detected; VectorRagService will use in-memory cosine similarity.", product);
                return;
            }
            jdbcTemplate.execute("CREATE EXTENSION IF NOT EXISTS vector");
            jdbcTemplate.execute("""
                CREATE TABLE IF NOT EXISTS code_chunks (
                    id VARCHAR(64) PRIMARY KEY,
                    repository_id VARCHAR(64) NOT NULL,
                    file_path TEXT NOT NULL,
                    chunk_index INT NOT NULL,
                    content TEXT NOT NULL,
                    embedding vector(768) NOT NULL,
                    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
                )
                """);
            jdbcTemplate.execute("CREATE INDEX IF NOT EXISTS idx_code_chunks_repo ON code_chunks (repository_id)");
            pgVectorReady = true;
            log.info("Neon PostgreSQL pgvector RAG store initialized (dim={}).", EMBEDDING_DIM);
        } catch (Exception e) {
            log.warn("pgvector initialization skipped (falling back to in-memory vector store): {}", e.getMessage());
            pgVectorReady = false;
        }
    }

    public boolean isPgVectorReady() {
        return pgVectorReady;
    }

    /**
     * Chunks key source files and indexes their Gemini embeddings into Neon pgvector.
     * Fails gracefully if no Gemini API key is configured or rate-limited.
     */
    public int indexRepository(String repoId, Map<String, String> fileContents) {
        if (fileContents == null || fileContents.isEmpty() || !geminiService.isConfigured()) {
            return 0;
        }

        List<Map.Entry<String, String>> candidates = fileContents.entrySet().stream()
                .filter(e -> isIndexableFile(e.getKey()) && e.getValue() != null && !e.getValue().isBlank())
                .sorted((a, b) -> Integer.compare(scoreFilePriority(b.getKey()), scoreFilePriority(a.getKey())))
                .limit(MAX_FILES_TO_INDEX)
                .toList();

        List<String> paths = new ArrayList<>();
        List<Integer> indices = new ArrayList<>();
        List<String> texts = new ArrayList<>();

        for (Map.Entry<String, String> entry : candidates) {
            List<String> chunks = codeChunker.chunk(entry.getKey(), entry.getValue());
            for (int i = 0; i < chunks.size() && texts.size() < MAX_CHUNKS_PER_REPO; i++) {
                paths.add(entry.getKey());
                indices.add(i);
                texts.add(chunks.get(i));
            }
            if (texts.size() >= MAX_CHUNKS_PER_REPO) break;
        }

        if (texts.isEmpty()) {
            return 0;
        }

        List<float[]> embeddings = geminiService.batchEmbedTexts(texts, EMBEDDING_DIM);
        if (embeddings.size() != texts.size()) {
            return 0;
        }

        if (pgVectorReady) {
            try {
                jdbcTemplate.update("DELETE FROM code_chunks WHERE repository_id = ?", repoId);
                for (int i = 0; i < texts.size(); i++) {
                    String vecLiteral = toVectorLiteral(embeddings.get(i));
                    jdbcTemplate.update(
                            "INSERT INTO code_chunks (id, repository_id, file_path, chunk_index, content, embedding) VALUES (?, ?, ?, ?, ?, ?::vector)",
                            UUID.randomUUID().toString(),
                            repoId,
                            paths.get(i),
                            indices.get(i),
                            texts.get(i),
                            vecLiteral
                    );
                }
                log.info("Indexed {} semantic code chunks into Neon pgvector for repo {}", texts.size(), repoId);
                return texts.size();
            } catch (Exception e) {
                log.warn("Failed to insert chunks into pgvector, storing in memory: {}", e.getMessage());
            }
        }

        List<InMemoryChunk> memChunks = new ArrayList<>();
        for (int i = 0; i < texts.size(); i++) {
            memChunks.add(new InMemoryChunk(paths.get(i), indices.get(i), texts.get(i), embeddings.get(i)));
        }
        memoryStore.put(repoId, memChunks);
        return memChunks.size();
    }

    /**
     * Performs semantic vector search for the top-K code chunks matching the question.
     */
    public List<RetrievedChunk> searchSimilarChunks(String repoId, String query, int topK) {
        if (query == null || query.isBlank() || !geminiService.isConfigured()) {
            return Collections.emptyList();
        }

        float[] queryVec = geminiService.embedText(query, EMBEDDING_DIM);
        if (queryVec == null || queryVec.length != EMBEDDING_DIM) {
            return Collections.emptyList();
        }

        if (pgVectorReady) {
            try {
                String vecLiteral = toVectorLiteral(queryVec);
                return jdbcTemplate.query(
                        """
                        SELECT file_path, chunk_index, content, 1 - (embedding <=> ?::vector) AS score
                        FROM code_chunks
                        WHERE repository_id = ?
                        ORDER BY embedding <=> ?::vector
                        LIMIT ?
                        """,
                        (rs, rowNum) -> new RetrievedChunk(
                                rs.getString("file_path"),
                                rs.getInt("chunk_index"),
                                rs.getString("content"),
                                rs.getDouble("score")
                        ),
                        vecLiteral, repoId, vecLiteral, topK
                );
            } catch (Exception e) {
                log.warn("pgvector similarity query failed: {}", e.getMessage());
            }
        }

        List<InMemoryChunk> memChunks = memoryStore.get(repoId);
        if (memChunks == null || memChunks.isEmpty()) {
            return Collections.emptyList();
        }

        return memChunks.stream()
                .map(c -> new RetrievedChunk(c.filePath(), c.chunkIndex(), c.content(), cosineSimilarity(queryVec, c.embedding())))
                .sorted((a, b) -> Double.compare(b.score(), a.score()))
                .limit(topK)
                .toList();
    }

    public void deleteRepositoryChunks(String repoId) {
        memoryStore.remove(repoId);
        if (pgVectorReady) {
            try {
                jdbcTemplate.update("DELETE FROM code_chunks WHERE repository_id = ?", repoId);
            } catch (Exception e) {
                log.warn("Failed to delete pgvector chunks for {}: {}", repoId, e.getMessage());
            }
        }
    }

    public long getTotalIndexedChunks() {
        if (pgVectorReady) {
            try {
                Long count = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM code_chunks", Long.class);
                return count != null ? count : 0L;
            } catch (Exception ignored) {}
        }
        return memoryStore.values().stream().mapToLong(List::size).sum();
    }

    private boolean isIndexableFile(String path) {
        String lower = path.toLowerCase();
        return lower.endsWith(".java") || lower.endsWith(".py") || lower.endsWith(".ts")
                || lower.endsWith(".tsx") || lower.endsWith(".js") || lower.endsWith(".jsx")
                || lower.endsWith(".go") || lower.endsWith(".rs") || lower.endsWith(".cs")
                || lower.endsWith(".md") || lower.endsWith(".yml") || lower.endsWith(".yaml");
    }

    private int scoreFilePriority(String path) {
        String lower = path.toLowerCase();
        if (lower.contains("controller") || lower.contains("service") || lower.contains("route")) return 5;
        if (lower.contains("entity") || lower.contains("model") || lower.contains("schema")) return 4;
        if (lower.contains("app.") || lower.contains("main.") || lower.equals("readme.md")) return 3;
        return 1;
    }

    private String toVectorLiteral(float[] vec) {
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < vec.length; i++) {
            if (i > 0) sb.append(',');
            sb.append(vec[i]);
        }
        sb.append(']');
        return sb.toString();
    }

    private double cosineSimilarity(float[] a, float[] b) {
        if (a.length != b.length) return 0.0;
        double dot = 0.0, normA = 0.0, normB = 0.0;
        for (int i = 0; i < a.length; i++) {
            dot += a[i] * b[i];
            normA += a[i] * a[i];
            normB += b[i] * b[i];
        }
        if (normA == 0.0 || normB == 0.0) return 0.0;
        return dot / (Math.sqrt(normA) * Math.sqrt(normB));
    }
}
