package com.repomind;

import com.repomind.service.CodeChunker;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class CodeChunkerTest {

    private final CodeChunker chunker = new CodeChunker();

    @Test
    void returnsEmptyListForBlankContent() {
        assertTrue(chunker.chunk("App.java", "   \n  ").isEmpty());
        assertTrue(chunker.chunk("App.java", null).isEmpty());
    }

    @Test
    void keepsSmallFileAsSingleAnnotatedChunk() {
        List<String> chunks = chunker.chunk("src/Main.java", "public class Main {}");
        assertEquals(1, chunks.size());
        assertTrue(chunks.get(0).startsWith("// File: src/Main.java\n"));
        assertTrue(chunks.get(0).contains("public class Main {}"));
    }

    @Test
    void splitsLargeFileIntoOverlappingLineAwareChunks() {
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < 80; i++) {
            sb.append("public void method").append(i).append("() { System.out.println(").append(i).append("); }\n");
        }
        List<String> chunks = chunker.chunk("src/BigService.java", sb.toString(), 600, 100);
        assertTrue(chunks.size() > 3);
        for (String c : chunks) {
            assertTrue(c.startsWith("// File: src/BigService.java\n"));
        }
    }
}
