# Gitly AI — Visual Repository Intelligence & Hybrid RAG Platform

> **Understand any unfamiliar GitHub repository visually. Powered by Neon `pgvector` Hybrid RAG, real-time SSE token streaming, agentic tool calling, and interactive Mermaid architecture topologies.**

---

## 📌 Overview

**Gitly AI** is an AI-native codebase intelligence platform built with **Java 17 / Spring Boot 3.3**, **Neon PostgreSQL (`pgvector`)**, **Google Gemini API**, and **React 18 + TypeScript + Tailwind CSS**.

Provide any public GitHub repository URL and Gitly AI clones the repository, parses multi-language components and APIs, chunks and indexes source files into `pgvector` embeddings, synthesizes interactive **Mermaid architecture & ER diagrams**, and provides a **real-time streaming AI Copilot** backed by Hybrid RAG and bounded agentic tool calling.

---

## ✨ Key Engineering Highlights

1. **Hybrid RAG (`Neon pgvector` + Lexical Ranking):**
   - [`CodeChunker`](backend/src/main/java/com/repomind/service/CodeChunker.java) splits source files into line-aware overlapping chunks.
   - [`VectorRagService`](backend/src/main/java/com/repomind/service/VectorRagService.java) batch-embeds chunks via Gemini's free-tier `gemini-embedding-001` (`768`-dim) and stores them in **Neon PostgreSQL `pgvector`** (with automatic in-memory cosine similarity fallback for H2 dev/test).
   - Queries combine semantic vector similarity (`<=>` cosine distance) with AST/keyword component ranking.

2. **Real-Time SSE Streaming & Agentic Tool Calling:**
   - `POST /api/v1/repositories/{id}/chat/stream` streams tokens in real time over **Server-Sent Events (`SseEmitter`)** using Gemini's `:streamGenerateContent?alt=sse`.
   - [`GeminiAIService`](backend/src/main/java/com/repomind/service/GeminiAIService.java) supports bounded **Gemini Function Calling** (`read_file`, `search_code`) so the agent can inspect additional files on demand.

3. **Resilient Multi-Model LLM Gateway:**
   - Dynamically discovers supported `generateContent` models, prioritizes high-quota free-tier models (`gemini-3.5-flash-lite`, `gemini-3.1-flash-lite`), filters retired models (`gemini-2.5-flash`), caps fallback retries (`MAX_FALLBACK_ATTEMPTS = 3`), aborts fast on `400 FAILED_PRECONDITION` region blocks, and falls back seamlessly to a deterministic offline reasoning engine.

4. **LLM Observability & Multi-Tenant Session Persistence:**
   - Tracks `latencyMs`, `promptTokens`, `completionTokens`, and `totalTokens` (`usageMetadata`) per assistant turn in PostgreSQL (`chat_messages`).
   - Exposes `GET /api/v1/repositories/metrics` for aggregate latency, token consumption, `pgvector` chunk counts, and Gemini vs. fallback ratios.
   - Isolates user chat histories via `X-Session-Token` and prunes stale clones via [`CachePruningService`](backend/src/main/java/com/repomind/service/CachePruningService.java).

5. **Mermaid Grammar Sanitizer & Responsive Liquid Glass UI:**
   - [`mermaidSanitizer.ts`](frontend/src/lib/mermaidSanitizer.ts) normalizes multi-word `subgraph` IDs, edge/node quoting, and `erDiagram` generic types before `mermaid.parse()` validation.
   - Apple Liquid Glass + Soft Burgundy responsive UI adapted across desktop, tablet, and mobile (`320px`–`1920px`).

---

## 🏗️ System Architecture

```mermaid
flowchart TB
    Client["React 18 + TypeScript UI<br/>(SSE Stream + Mermaid Viewer)"]

    subgraph Backend ["Spring Boot 3.3 Backend (Java 17)"]
        Controller["RepositoryController<br/>(/api/v1/repositories)"]
        Understanding["RepositoryUnderstandingService<br/>(AST + Hybrid RAG + Tool Executor)"]
        Chunker["CodeChunker & VectorRagService"]
        Gemini["GeminiAIService<br/>(SSE + Function Calling + Embeddings)"]
    end

    subgraph Persistence ["Neon PostgreSQL (Free Tier)"]
        PG[("Relational Tables<br/>repositories, chat_sessions, chat_messages")]
        PGV[("pgvector Store<br/>code_chunks vector(768)")]
    end

    Client -->|"REST / SSE"| Controller
    Controller --> Understanding
    Understanding --> Chunker
    Understanding --> Gemini
    Chunker -->|"Batch Embeddings"| Gemini
    Chunker -->|"Cosine Similarity"| PGV
    Understanding -->|"JPA / Hibernate"| PG
```

---

## 🚀 Quickstart (100% Free Local & Cloud Setup)

### Prerequisites
- **Java 17+**, **Apache Maven 3.8+**
- **Node.js 22+**, **npm**
- **Git** in `PATH`
- *(Optional)* Free **Neon PostgreSQL** database ([neon.tech](https://neon.tech)) & **Google Gemini API Key** ([aistudio.google.com](https://aistudio.google.com))

### 1. Configure Environment
Copy `.env.example` to `.env` (already gitignored):
```bash
SPRING_DATASOURCE_URL=jdbc:postgresql://<your-neon-host>/neondb?sslmode=require
SPRING_DATASOURCE_USERNAME=neondb_owner
SPRING_DATASOURCE_PASSWORD=your_password
GEMINI_API_KEY=your_gemini_api_key
```
*(Or run with the `dev` Spring profile `mvn spring-boot:run -Dspring-boot.run.profiles=dev` for zero-setup H2 in-memory mode.)*

### 2. Run Backend & Frontend
```bash
# Terminal 1: Backend (http://localhost:8080)
cd backend
mvn spring-boot:run

# Terminal 2: Frontend (http://localhost:3000)
cd frontend
npm install
npm run dev
```

### 3. Run Tests
```bash
# Backend JUnit 5 tests
cd backend && mvn test

# Frontend Mermaid sanitizer tests
cd frontend && npm test
```
