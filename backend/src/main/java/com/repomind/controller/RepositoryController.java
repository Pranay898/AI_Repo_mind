package com.repomind.controller;

import com.repomind.dto.AnalyzeRepoRequest;
import com.repomind.dto.ChatRequest;
import com.repomind.dto.RepositoryAnalysisResult;
import com.repomind.service.GeminiAIService;
import com.repomind.service.RepositoryUnderstandingService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.util.List;
import java.util.Map;
import java.util.concurrent.CompletableFuture;

@RestController
@RequestMapping("/api/v1/repositories")
@RequiredArgsConstructor
@Tag(name = "Gitly AI", description = "Repository analysis, file inspection, streaming AI Copilot, and observability APIs")
public class RepositoryController {

    private final RepositoryUnderstandingService understandingService;
    private final GeminiAIService geminiService;

    @GetMapping("/health")
    @Operation(summary = "Health and Gemini AI status check")
    public ResponseEntity<Map<String, Object>> health() {
        return ResponseEntity.ok(Map.of(
                "status", "UP",
                "service", "Gitly AI Backend",
                "geminiConfigured", geminiService.isConfigured()
        ));
    }

    @PostMapping("/config/api-key")
    @Operation(summary = "Set or update Gemini API key at runtime without restarting the server")
    public ResponseEntity<Map<String, Object>> updateApiKey(@RequestBody Map<String, String> body) {
        String key = body.getOrDefault("apiKey", "");
        geminiService.setRuntimeApiKey(key);
        return ResponseEntity.ok(Map.of(
                "geminiConfigured", geminiService.isConfigured(),
                "message", geminiService.isConfigured()
                        ? "Gemini API Key saved and active!"
                        : "API key was empty; using Local Codebase Reasoning Agent."
        ));
    }

    @PostMapping("/analyze")
    @Operation(summary = "Clone and analyze any public GitHub repository across all languages")
    public ResponseEntity<RepositoryAnalysisResult> analyzeRepository(
            @RequestHeader(value = "X-Session-Token", required = false) String sessionToken,
            @Valid @RequestBody AnalyzeRepoRequest request) {
        return ResponseEntity.ok(understandingService.analyzeRepository(
                request.getRepositoryUrl(), request.getBranch(), sessionToken, request.isForceRefresh()));
    }

    @GetMapping
    @Operation(summary = "List all analyzed repositories in current session")
    public ResponseEntity<List<RepositoryAnalysisResult>> listRepositories() {
        return ResponseEntity.ok(understandingService.listAllAnalyzed());
    }

    @GetMapping("/{repositoryId}")
    @Operation(summary = "Get full repository analysis result")
    public ResponseEntity<RepositoryAnalysisResult> getRepository(@PathVariable String repositoryId) {
        return ResponseEntity.ok(understandingService.getAnalysis(repositoryId));
    }

    @GetMapping("/{repositoryId}/file")
    @Operation(summary = "Get raw source code and metadata of a specific file in the repository")
    public ResponseEntity<Map<String, Object>> getFile(
            @PathVariable String repositoryId,
            @RequestParam String path) {
        return ResponseEntity.ok(understandingService.getFileContent(repositoryId, path));
    }

    @PostMapping("/{repositoryId}/chat")
    @Operation(summary = "Ask Gemini AI or Codebase Reasoning Agent questions about the repository with file context")
    public ResponseEntity<Map<String, Object>> chat(
            @PathVariable String repositoryId,
            @RequestHeader(value = "X-Session-Token", required = false) String sessionToken,
            @Valid @RequestBody ChatRequest request) {
        return ResponseEntity.ok(understandingService.answerChatQuestion(repositoryId, request, sessionToken));
    }

    @PostMapping(value = "/{repositoryId}/chat/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    @Operation(summary = "Stream AI response tokens in real time via Server-Sent Events (SSE)")
    public SseEmitter streamChat(
            @PathVariable String repositoryId,
            @RequestHeader(value = "X-Session-Token", required = false) String sessionToken,
            @Valid @RequestBody ChatRequest request) {
        SseEmitter emitter = new SseEmitter(90_000L);
        CompletableFuture.runAsync(() -> understandingService.streamChatQuestion(repositoryId, request, sessionToken, emitter));
        return emitter;
    }

    @GetMapping("/metrics")
    @Operation(summary = "Get LLM observability, token usage, latency, and pgvector RAG metrics")
    public ResponseEntity<Map<String, Object>> getMetrics() {
        return ResponseEntity.ok(understandingService.getObservabilityMetrics());
    }

    @GetMapping("/{repositoryId}/chat-history")
    @Operation(summary = "Get persisted chat history for the repository and session")
    public ResponseEntity<List<Map<String, Object>>> getChatHistory(
            @PathVariable String repositoryId,
            @RequestHeader(value = "X-Session-Token", required = false) String sessionToken) {
        return ResponseEntity.ok(understandingService.getChatHistory(repositoryId, sessionToken));
    }

    @DeleteMapping("/{repositoryId}/cache")
    @Operation(summary = "Clear cached repository files and analysis records to force fresh clone")
    public ResponseEntity<Map<String, Object>> clearCache(@PathVariable String repositoryId) {
        understandingService.clearCache(repositoryId);
        return ResponseEntity.ok(Map.of(
                "status", "SUCCESS",
                "message", "Repository cache cleared successfully. Next request will perform a fresh clone."
        ));
    }
}
