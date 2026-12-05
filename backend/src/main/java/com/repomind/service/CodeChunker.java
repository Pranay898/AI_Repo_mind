package com.repomind.service;

import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

/**
 * Splits source files into overlapping line-aware chunks for embedding and RAG retrieval.
 */
@Component
public class CodeChunker {

    public static final int DEFAULT_CHUNK_CHARS = 1400;
    public static final int DEFAULT_OVERLAP_CHARS = 200;

    public List<String> chunk(String filePath, String content) {
        return chunk(filePath, content, DEFAULT_CHUNK_CHARS, DEFAULT_OVERLAP_CHARS);
    }

    public List<String> chunk(String filePath, String content, int maxChars, int overlapChars) {
        List<String> chunks = new ArrayList<>();
        if (content == null || content.isBlank()) {
            return chunks;
        }

        String normalized = content.replace("\r\n", "\n").trim();
        if (normalized.length() <= maxChars) {
            chunks.add("// File: " + filePath + "\n" + normalized);
            return chunks;
        }

        int start = 0;
        int len = normalized.length();
        while (start < len) {
            int end = Math.min(len, start + maxChars);
            if (end < len) {
                int lastNewline = normalized.lastIndexOf('\n', end);
                if (lastNewline > start + (maxChars / 2)) {
                    end = lastNewline;
                }
            }
            String slice = normalized.substring(start, end).trim();
            if (!slice.isEmpty()) {
                chunks.add("// File: " + filePath + "\n" + slice);
            }
            if (end >= len) {
                break;
            }
            int nextStart = Math.max(start + 1, end - overlapChars);
            start = nextStart;
        }
        return chunks;
    }
}
