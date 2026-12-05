package com.repomind.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.io.File;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.file.Files;
import java.time.Duration;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.Consumer;
import java.util.function.Function;
import java.util.stream.Stream;

@Service
@Slf4j
public class GeminiAIService {

    private static final int MAX_FALLBACK_ATTEMPTS = 3;
    private static final int MAX_TOOL_HOPS = 2;

    private volatile String apiKey;
    private final String configuredModel;
    private volatile HttpClient httpClient;
    private final ObjectMapper objectMapper;

    // Cache the last verified working model so subsequent requests are instant
    private volatile String lastWorkingModel;

    // Cache discovered models per API key
    private final Map<String, List<String>> discoveredModelsCache = new ConcurrentHashMap<>();

    public record ChatResponse(
            String text,
            String model,
            int promptTokens,
            int completionTokens,
            int totalTokens
    ) {}

    // Fallback models in priority order: prioritizing high-quota Flash-Lite models (15 RPM / 500 RPD)
    private static final String[] STATIC_FALLBACK_MODELS = {
            "gemini-3.5-flash-lite",
            "gemini-3.1-flash-lite",
            "gemini-3.5-flash",
            "gemini-3.8-flash",
            "gemini-3.6-flash",
            "gemini-flash-latest"
    };

    public GeminiAIService(
            @Value("${gitly.gemini.api-key:${repomind.gemini.api-key:}}") String injectedKey,
            @Value("${gitly.gemini.model:${repomind.gemini.model:gemini-3.5-flash-lite}}") String configuredModel) {
        this.configuredModel = configuredModel;
        this.objectMapper = new ObjectMapper();
        this.apiKey = resolveApiKey(injectedKey);
        if (isConfigured()) {
            log.info("GeminiAIService initialized with API key (length={})", this.apiKey.length());
        } else {
            log.info("GeminiAIService initialized without API key; local Codebase Reasoning Engine will be used until key is provided.");
        }
    }

    private HttpClient getHttpClient() {
        if (httpClient == null) {
            synchronized (this) {
                if (httpClient == null) {
                    httpClient = HttpClient.newBuilder()
                            .connectTimeout(Duration.ofSeconds(15))
                            .build();
                }
            }
        }
        return httpClient;
    }

    private String resolveApiKey(String injectedKey) {
        if (injectedKey != null && !injectedKey.trim().isEmpty()) {
            return injectedKey.trim();
        }
        String envKey = System.getenv("GEMINI_API_KEY");
        if (envKey != null && !envKey.trim().isEmpty()) {
            return envKey.trim();
        }
        String googleKey = System.getenv("GOOGLE_API_KEY");
        if (googleKey != null && !googleKey.trim().isEmpty()) {
            return googleKey.trim();
        }
        String[] candidates = {".env", "../.env", "../docker/.env", "backend/.env", "docker/.env"};
        for (String path : candidates) {
            try {
                File f = new File(path);
                if (f.exists() && f.isFile()) {
                    for (String line : Files.readAllLines(f.toPath())) {
                        String trimmed = line.trim();
                        if (trimmed.startsWith("GEMINI_API_KEY=") || trimmed.startsWith("GOOGLE_API_KEY=")) {
                            String val = trimmed.substring(trimmed.indexOf('=') + 1).trim()
                                    .replaceAll("^[\"']|[\"']$", "");
                            if (!val.isEmpty() && !val.startsWith("your_")) {
                                return val;
                            }
                        }
                    }
                }
            } catch (Exception ignored) {
            }
        }
        return "";
    }

    public void setRuntimeApiKey(String newKey) {
        if (newKey != null && !newKey.trim().isEmpty()) {
            this.apiKey = newKey.trim();
            this.lastWorkingModel = null;
            this.discoveredModelsCache.clear();
            log.info("Updated Gemini API key at runtime (length={})", this.apiKey.length());
        }
    }

    public boolean isConfigured() {
        return apiKey != null && !apiKey.trim().isEmpty();
    }

    public String getApiKey() {
        return apiKey;
    }

    public String generateText(String prompt) {
        return generateText(prompt, null);
    }

    public String generateText(String prompt, String overrideApiKey) {
        String activeKey = resolveActiveKey(overrideApiKey);
        if (activeKey == null) return null;

        List<String> modelsToTry = buildModelList(activeKey);
        int limit = Math.min(modelsToTry.size(), MAX_FALLBACK_ATTEMPTS);

        for (int i = 0; i < limit; i++) {
            String model = modelsToTry.get(i);
            InvocationResult result = invokeModel(model, prompt, activeKey);
            if (result.locationBlocked) {
                log.warn("Aborting Gemini fallback loop: server region is not supported for Gemini Free Tier API.");
                return null;
            }
            if (result.text != null && !result.text.isBlank()) {
                this.lastWorkingModel = model;
                return result.text;
            }
        }
        return null;
    }

    public String generateChat(
            String systemInstruction,
            List<Map<String, String>> history,
            String question,
            String overrideApiKey) {
        ChatResponse res = generateChatWithMetadata(systemInstruction, history, question, overrideApiKey, null, null);
        return res != null ? res.text() : null;
    }

    /**
     * Generates a chat response with optional agentic tool-calling (read_file, search_code)
     * and returns full token usage metadata.
     */
    public ChatResponse generateChatWithMetadata(
            String systemInstruction,
            List<Map<String, String>> history,
            String question,
            String overrideApiKey,
            Function<ToolCallRequest, String> toolExecutor,
            List<String> agentThoughts) {

        String activeKey = resolveActiveKey(overrideApiKey);
        if (activeKey == null) return null;

        List<String> modelsToTry = buildModelList(activeKey);
        int limit = Math.min(modelsToTry.size(), MAX_FALLBACK_ATTEMPTS);

        for (int i = 0; i < limit; i++) {
            String model = modelsToTry.get(i);
            InvocationResult result = toolExecutor != null
                    ? invokeChatWithTools(model, systemInstruction, history, question, activeKey, toolExecutor, agentThoughts)
                    : invokeChatModel(model, systemInstruction, history, question, activeKey);

            if (result.locationBlocked) {
                log.warn("Aborting Gemini chat fallback loop: server region is not supported for Gemini Free Tier API.");
                return null;
            }
            if (result.text != null && !result.text.isBlank()) {
                this.lastWorkingModel = model;
                return new ChatResponse(result.text, model, result.promptTokens, result.completionTokens, result.totalTokens);
            }
        }
        return null;
    }

    /**
     * Streams Gemini tokens in real time via SSE (:streamGenerateContent?alt=sse).
     */
    public ChatResponse streamChat(
            String systemInstruction,
            List<Map<String, String>> history,
            String question,
            String overrideApiKey,
            Consumer<String> onToken) {

        String activeKey = resolveActiveKey(overrideApiKey);
        if (activeKey == null) return null;

        List<String> modelsToTry = buildModelList(activeKey);
        int limit = Math.min(modelsToTry.size(), MAX_FALLBACK_ATTEMPTS);

        for (int i = 0; i < limit; i++) {
            String model = modelsToTry.get(i);
            InvocationResult result = invokeStreamChatModel(model, systemInstruction, history, question, activeKey, onToken);
            if (result.locationBlocked) {
                log.warn("Aborting Gemini stream fallback loop: server region is not supported for Gemini Free Tier API.");
                return null;
            }
            if (result.text != null && !result.text.isBlank()) {
                this.lastWorkingModel = model;
                return new ChatResponse(result.text, model, result.promptTokens, result.completionTokens, result.totalTokens);
            }
        }
        return null;
    }

    /**
     * Generates a single 768-d embedding vector using Gemini's free-tier embedding model.
     */
    public float[] embedText(String text, int dimensions) {
        List<float[]> res = batchEmbedTexts(List.of(text), dimensions);
        return res.isEmpty() ? null : res.get(0);
    }

    /**
     * Batch-embeds up to 60 chunks in minimal free-tier API calls using batchEmbedContents.
     */
    public List<float[]> batchEmbedTexts(List<String> texts, int dimensions) {
        String activeKey = resolveActiveKey(null);
        if (activeKey == null || texts == null || texts.isEmpty()) {
            return Collections.emptyList();
        }

        String[] embedModels = {"gemini-embedding-001", "text-embedding-004"};
        for (String embedModel : embedModels) {
            try {
                String url = "https://generativelanguage.googleapis.com/v1beta/models/"
                        + embedModel + ":batchEmbedContents?key=" + activeKey;

                List<Map<String, Object>> requests = new ArrayList<>();
                for (String t : texts) {
                    Map<String, Object> req = new LinkedHashMap<>();
                    req.put("model", "models/" + embedModel);
                    req.put("content", Map.of("parts", List.of(Map.of("text", t))));
                    req.put("outputDimensionality", dimensions);
                    requests.add(req);
                }

                String json = objectMapper.writeValueAsString(Map.of("requests", requests));
                HttpRequest request = HttpRequest.newBuilder()
                        .uri(URI.create(url))
                        .header("Content-Type", "application/json")
                        .POST(HttpRequest.BodyPublishers.ofString(json))
                        .timeout(Duration.ofSeconds(30))
                        .build();

                HttpResponse<String> response = getHttpClient().send(request, HttpResponse.BodyHandlers.ofString());
                if (response.statusCode() == 200) {
                    JsonNode root = objectMapper.readTree(response.body());
                    JsonNode embeddingsNode = root.path("embeddings");
                    if (embeddingsNode.isArray() && embeddingsNode.size() == texts.size()) {
                        List<float[]> vectors = new ArrayList<>(texts.size());
                        for (JsonNode emb : embeddingsNode) {
                            JsonNode values = emb.path("values");
                            float[] vec = new float[values.size()];
                            for (int j = 0; j < values.size(); j++) {
                                vec[j] = (float) values.get(j).asDouble();
                            }
                            vectors.add(vec);
                        }
                        return vectors;
                    }
                } else {
                    log.debug("Embedding model {} returned HTTP {}: {}", embedModel, response.statusCode(), response.body());
                }
            } catch (Exception e) {
                log.debug("Embedding model {} failed: {}", embedModel, e.getMessage());
            }
        }
        return Collections.emptyList();
    }

    public record ToolCallRequest(String name, Map<String, Object> args) {}

    private String resolveActiveKey(String overrideApiKey) {
        String activeKey = (overrideApiKey != null && !overrideApiKey.trim().isEmpty())
                ? overrideApiKey.trim()
                : this.apiKey;
        return (activeKey == null || activeKey.trim().isEmpty()) ? null : activeKey;
    }

    /**
     * Builds list of candidate models:
     * 1. Last successfully working model
     * 2. Configured model
     * 3. Discovered models from Google API (filtered for text/chat, prioritized by stability)
     * 4. Static fallbacks
     */
    List<String> buildModelList(String activeKey) {
        List<String> models = new ArrayList<>();

        if (lastWorkingModel != null && !lastWorkingModel.isBlank()) {
            models.add(lastWorkingModel);
        }

        if (configuredModel != null && !configuredModel.isBlank()) {
            String cleanConf = cleanModelName(configuredModel);
            if (!models.contains(cleanConf)) {
                models.add(cleanConf);
            }
        }

        List<String> discovered = discoveredModelsCache.get(activeKey);
        if (discovered == null || discovered.isEmpty()) {
            discovered = queryGoogleForSupportedModels(activeKey);
            if (!discovered.isEmpty()) {
                discoveredModelsCache.put(activeKey, discovered);
            }
        }

        if (discovered != null && !discovered.isEmpty()) {
            for (String dm : discovered) {
                if (!models.contains(dm)) {
                    models.add(dm);
                }
            }
        }

        for (String fallback : STATIC_FALLBACK_MODELS) {
            if (!models.contains(fallback)) {
                models.add(fallback);
            }
        }

        return models;
    }

    private List<String> queryGoogleForSupportedModels(String activeKey) {
        try {
            String url = "https://generativelanguage.googleapis.com/v1beta/models?key=" + activeKey;
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(url))
                    .GET()
                    .timeout(Duration.ofSeconds(10))
                    .build();

            HttpResponse<String> response = getHttpClient().send(request, HttpResponse.BodyHandlers.ofString());

            if (response.statusCode() == 200) {
                JsonNode root = objectMapper.readTree(response.body());
                JsonNode modelsArray = root.path("models");
                if (modelsArray.isArray() && !modelsArray.isEmpty()) {
                    List<String> usable = new ArrayList<>();
                    for (JsonNode m : modelsArray) {
                        JsonNode methods = m.path("supportedGenerationMethods");
                        boolean supportsGenerate = false;
                        if (methods.isArray()) {
                            for (JsonNode method : methods) {
                                if ("generateContent".equalsIgnoreCase(method.asText())) {
                                    supportsGenerate = true;
                                    break;
                                }
                            }
                        }
                        if (supportsGenerate) {
                            String name = cleanModelName(m.path("name").asText(""));
                            if (!name.isBlank()) {
                                if (!name.contains("-tts") && !name.contains("-image") && !name.contains("-transcribe")
                                        && !name.contains("lyria") && !name.contains("robotics") && !name.contains("computer-use")
                                        && !name.equals("gemini-2.5-flash") && !name.startsWith("gemini-2.0-") && !name.startsWith("gemini-1.5-")) {
                                    usable.add(name);
                                }
                            }
                        }
                    }

                    usable.sort((a, b) -> Integer.compare(scoreModel(b), scoreModel(a)));
                    log.info("Discovered and prioritized text Gemini models: {}", usable);
                    return usable;
                }
            } else {
                log.warn("ModelService.ListModels returned HTTP {}: {}", response.statusCode(), response.body());
            }
        } catch (Exception e) {
            log.warn("ModelService.ListModels call failed: {}", e.getMessage());
        }
        return Collections.emptyList();
    }

    int scoreModel(String name) {
        int score = 0;
        if (name.contains("flash")) score += 20;
        if (name.equals("gemini-3.5-flash-lite")) score += 60;
        else if (name.equals("gemini-3.1-flash-lite")) score += 55;
        else if (name.equals("gemini-3.5-flash")) score += 40;
        else if (name.equals("gemini-3.8-flash")) score += 10;
        else if (name.equals("gemini-3.6-flash")) score += 10;
        else if (name.contains("preview")) score -= 5;
        return score;
    }

    static final class InvocationResult {
        final String text;
        final boolean locationBlocked;
        final int promptTokens;
        final int completionTokens;
        final int totalTokens;

        InvocationResult(String text, boolean locationBlocked) {
            this(text, locationBlocked, 0, 0, 0);
        }

        InvocationResult(String text, boolean locationBlocked, int promptTokens, int completionTokens, int totalTokens) {
            this.text = text;
            this.locationBlocked = locationBlocked;
            this.promptTokens = promptTokens;
            this.completionTokens = completionTokens;
            this.totalTokens = totalTokens;
        }
    }

    boolean isLocationBlockedResponse(int statusCode, String body) {
        return statusCode == 400 && body != null
                && (body.contains("FAILED_PRECONDITION") || body.contains("location is not supported"));
    }

    String cleanModelName(String raw) {
        if (raw == null) return "";
        String s = raw.trim();
        if (s.startsWith("models/")) {
            s = s.substring("models/".length());
        }
        return s;
    }

    private InvocationResult invokeModel(String model, String prompt, String activeKey) {
        String cleanModel = cleanModelName(model);
        try {
            String url = "https://generativelanguage.googleapis.com/v1beta/models/"
                    + cleanModel + ":generateContent?key=" + activeKey;

            Map<String, Object> body = Map.of(
                    "contents", List.of(
                            Map.of("parts", List.of(Map.of("text", prompt)))
                    )
            );

            String json = objectMapper.writeValueAsString(body);
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(url))
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(json))
                    .timeout(Duration.ofSeconds(45))
                    .build();

            HttpResponse<String> response = getHttpClient().send(request, HttpResponse.BodyHandlers.ofString());

            if (response.statusCode() == 200) {
                return parseInvocationSuccess(response.body());
            } else if (isLocationBlockedResponse(response.statusCode(), response.body())) {
                log.warn("Gemini model {} blocked by region (HTTP 400 FAILED_PRECONDITION): {}", cleanModel, response.body());
                return new InvocationResult(null, true);
            } else if (response.statusCode() == 503 || response.statusCode() == 429) {
                log.warn("Gemini model {} returned HTTP {}: high demand/rate-limited, failing over to next model...", cleanModel, response.statusCode());
            } else {
                log.warn("Gemini model {} returned HTTP {}: {}", cleanModel, response.statusCode(), response.body());
            }
        } catch (Exception e) {
            log.warn("Gemini model {} invocation failed: {}", cleanModel, e.getMessage());
        }
        return new InvocationResult(null, false);
    }

    private List<Map<String, Object>> buildChatContents(List<Map<String, String>> history, String question) {
        List<Map<String, Object>> contents = new ArrayList<>();
        if (history != null && !history.isEmpty()) {
            for (Map<String, String> item : history) {
                String role = item.getOrDefault("role", "user");
                String text = item.getOrDefault("text", "");
                if (!text.isBlank()) {
                    String geminiRole = "assistant".equalsIgnoreCase(role) || "model".equalsIgnoreCase(role)
                            ? "model"
                            : "user";
                    contents.add(new LinkedHashMap<>(Map.of(
                            "role", geminiRole,
                            "parts", List.of(Map.of("text", text))
                    )));
                }
            }
        }
        contents.add(new LinkedHashMap<>(Map.of(
                "role", "user",
                "parts", List.of(Map.of("text", question))
        )));
        return contents;
    }

    private InvocationResult invokeChatModel(
            String model,
            String systemInstruction,
            List<Map<String, String>> history,
            String question,
            String activeKey) {

        String cleanModel = cleanModelName(model);
        try {
            String url = "https://generativelanguage.googleapis.com/v1beta/models/"
                    + cleanModel + ":generateContent?key=" + activeKey;

            Map<String, Object> body = new HashMap<>();
            body.put("contents", buildChatContents(history, question));
            if (systemInstruction != null && !systemInstruction.isBlank()) {
                body.put("system_instruction", Map.of("parts", List.of(Map.of("text", systemInstruction))));
            }

            String json = objectMapper.writeValueAsString(body);
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(url))
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(json))
                    .timeout(Duration.ofSeconds(45))
                    .build();

            HttpResponse<String> response = getHttpClient().send(request, HttpResponse.BodyHandlers.ofString());

            if (response.statusCode() == 200) {
                return parseInvocationSuccess(response.body());
            } else if (isLocationBlockedResponse(response.statusCode(), response.body())) {
                log.warn("Gemini chat model {} blocked by region (HTTP 400 FAILED_PRECONDITION): {}", cleanModel, response.body());
                return new InvocationResult(null, true);
            } else if (response.statusCode() == 503 || response.statusCode() == 429) {
                log.warn("Gemini chat model {} returned HTTP {}: high demand/rate-limited, failing over to next model...", cleanModel, response.statusCode());
            } else if (response.statusCode() == 400 && systemInstruction != null) {
                String combinedPrompt = systemInstruction + "\n\nUser Question: " + question;
                return invokeModel(cleanModel, combinedPrompt, activeKey);
            } else {
                log.warn("Gemini chat model {} returned HTTP {}: {}", cleanModel, response.statusCode(), response.body());
            }
        } catch (Exception e) {
            log.warn("Gemini chat model {} invocation failed: {}", cleanModel, e.getMessage());
        }
        return new InvocationResult(null, false);
    }

    /**
     * Bounded agentic tool-calling loop (read_file, search_code) using Gemini Function Declarations.
     */
    private InvocationResult invokeChatWithTools(
            String model,
            String systemInstruction,
            List<Map<String, String>> history,
            String question,
            String activeKey,
            Function<ToolCallRequest, String> toolExecutor,
            List<String> agentThoughts) {

        String cleanModel = cleanModelName(model);
        List<Map<String, Object>> contents = buildChatContents(history, question);

        List<Map<String, Object>> tools = List.of(Map.of(
                "functionDeclarations", List.of(
                        Map.of(
                                "name", "read_file",
                                "description", "Reads the full source code of a file in the repository by its relative path.",
                                "parameters", Map.of(
                                        "type", "OBJECT",
                                        "properties", Map.of("path", Map.of("type", "STRING", "description", "Relative file path")),
                                        "required", List.of("path")
                                )
                        ),
                        Map.of(
                                "name", "search_code",
                                "description", "Searches repository files for a symbol, class, function, or keyword.",
                                "parameters", Map.of(
                                        "type", "OBJECT",
                                        "properties", Map.of("keyword", Map.of("type", "STRING", "description", "Search keyword or symbol name")),
                                        "required", List.of("keyword")
                                )
                        )
                )
        ));

        int totalPrompt = 0, totalComp = 0, totalAll = 0;

        try {
            for (int hop = 0; hop <= MAX_TOOL_HOPS; hop++) {
                String url = "https://generativelanguage.googleapis.com/v1beta/models/"
                        + cleanModel + ":generateContent?key=" + activeKey;

                Map<String, Object> body = new HashMap<>();
                body.put("contents", contents);
                body.put("tools", tools);
                if (systemInstruction != null && !systemInstruction.isBlank()) {
                    body.put("system_instruction", Map.of("parts", List.of(Map.of("text", systemInstruction))));
                }

                HttpRequest request = HttpRequest.newBuilder()
                        .uri(URI.create(url))
                        .header("Content-Type", "application/json")
                        .POST(HttpRequest.BodyPublishers.ofString(objectMapper.writeValueAsString(body)))
                        .timeout(Duration.ofSeconds(45))
                        .build();

                HttpResponse<String> response = getHttpClient().send(request, HttpResponse.BodyHandlers.ofString());

                if (isLocationBlockedResponse(response.statusCode(), response.body())) {
                    return new InvocationResult(null, true);
                }
                if (response.statusCode() != 200) {
                    if (hop == 0 && response.statusCode() == 400) {
                        // Model doesn't support tools; fall back cleanly to standard chat
                        return invokeChatModel(cleanModel, systemInstruction, history, question, activeKey);
                    }
                    return new InvocationResult(null, false);
                }

                JsonNode root = objectMapper.readTree(response.body());
                JsonNode usage = root.path("usageMetadata");
                totalPrompt += usage.path("promptTokenCount").asInt(0);
                totalComp += usage.path("candidatesTokenCount").asInt(0);
                totalAll += usage.path("totalTokenCount").asInt(0);

                JsonNode parts = root.path("candidates").path(0).path("content").path("parts");
                if (!parts.isArray() || parts.isEmpty()) {
                    return new InvocationResult(null, false);
                }

                JsonNode functionCallNode = null;
                StringBuilder textOut = new StringBuilder();
                for (JsonNode p : parts) {
                    if (p.has("functionCall")) {
                        functionCallNode = p.get("functionCall");
                    } else if (p.has("text")) {
                        textOut.append(p.path("text").asText(""));
                    }
                }

                if (functionCallNode == null) {
                    return new InvocationResult(textOut.toString(), false, totalPrompt, totalComp, totalAll);
                }

                String fnName = functionCallNode.path("name").asText("");
                Map<String, Object> argsMap = objectMapper.convertValue(
                        functionCallNode.path("args"),
                        objectMapper.getTypeFactory().constructMapType(Map.class, String.class, Object.class)
                );

                if (agentThoughts != null) {
                    agentThoughts.add("Agent tool call: " + fnName + "(" + argsMap + ")");
                }

                String toolResult = toolExecutor.apply(new ToolCallRequest(fnName, argsMap));

                // Append model functionCall and user functionResponse turns
                contents.add(Map.of(
                        "role", "model",
                        "parts", List.of(Map.of("functionCall", Map.of("name", fnName, "args", argsMap)))
                ));
                contents.add(Map.of(
                        "role", "user",
                        "parts", List.of(Map.of("functionResponse", Map.of(
                                "name", fnName,
                                "response", Map.of("result", toolResult)
                        )))
                ));
            }
        } catch (Exception e) {
            log.warn("Gemini tool-calling failed on {}: {}", cleanModel, e.getMessage());
        }
        return new InvocationResult(null, false);
    }

    private InvocationResult invokeStreamChatModel(
            String model,
            String systemInstruction,
            List<Map<String, String>> history,
            String question,
            String activeKey,
            Consumer<String> onToken) {

        String cleanModel = cleanModelName(model);
        try {
            String url = "https://generativelanguage.googleapis.com/v1beta/models/"
                    + cleanModel + ":streamGenerateContent?alt=sse&key=" + activeKey;

            Map<String, Object> body = new HashMap<>();
            body.put("contents", buildChatContents(history, question));
            if (systemInstruction != null && !systemInstruction.isBlank()) {
                body.put("system_instruction", Map.of("parts", List.of(Map.of("text", systemInstruction))));
            }

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(url))
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(objectMapper.writeValueAsString(body)))
                    .timeout(Duration.ofSeconds(60))
                    .build();

            HttpResponse<Stream<String>> response = getHttpClient().send(request, HttpResponse.BodyHandlers.ofLines());
            if (response.statusCode() != 200) {
                String errBody = response.body().reduce("", (a, b) -> a + b);
                if (isLocationBlockedResponse(response.statusCode(), errBody)) {
                    return new InvocationResult(null, true);
                }
                log.warn("Gemini stream model {} returned HTTP {}", cleanModel, response.statusCode());
                return new InvocationResult(null, false);
            }

            StringBuilder fullText = new StringBuilder();
            int[] tokens = new int[3];
            response.body().forEach(line -> {
                if (line != null && line.startsWith("data:")) {
                    String payload = line.substring(5).trim();
                    if (payload.isEmpty() || "[DONE]".equals(payload)) return;
                    try {
                        JsonNode root = objectMapper.readTree(payload);
                        JsonNode parts = root.path("candidates").path(0).path("content").path("parts");
                        if (parts.isArray()) {
                            for (JsonNode p : parts) {
                                String chunk = p.path("text").asText("");
                                if (!chunk.isEmpty()) {
                                    fullText.append(chunk);
                                    if (onToken != null) onToken.accept(chunk);
                                }
                            }
                        }
                        JsonNode usage = root.path("usageMetadata");
                        if (!usage.isMissingNode()) {
                            tokens[0] = Math.max(tokens[0], usage.path("promptTokenCount").asInt(0));
                            tokens[1] = Math.max(tokens[1], usage.path("candidatesTokenCount").asInt(0));
                            tokens[2] = Math.max(tokens[2], usage.path("totalTokenCount").asInt(0));
                        }
                    } catch (Exception ignored) {}
                }
            });

            if (fullText.isEmpty()) {
                return new InvocationResult(null, false);
            }
            return new InvocationResult(fullText.toString(), false, tokens[0], tokens[1], tokens[2]);
        } catch (Exception e) {
            log.warn("Gemini stream model {} failed: {}", cleanModel, e.getMessage());
        }
        return new InvocationResult(null, false);
    }

    InvocationResult parseInvocationSuccess(String responseBody) {
        try {
            JsonNode root = objectMapper.readTree(responseBody);
            String text = extractTextFromRoot(root);
            JsonNode usage = root.path("usageMetadata");
            int prompt = usage.path("promptTokenCount").asInt(0);
            int comp = usage.path("candidatesTokenCount").asInt(0);
            int total = usage.path("totalTokenCount").asInt(0);
            return new InvocationResult(text, false, prompt, comp, total);
        } catch (Exception e) {
            log.error("Failed to parse Gemini JSON response: {}", e.getMessage());
        }
        return new InvocationResult(null, false);
    }

    private String extractTextFromRoot(JsonNode root) {
        JsonNode candidates = root.path("candidates");
        if (candidates.isArray() && !candidates.isEmpty()) {
            JsonNode parts = candidates.get(0).path("content").path("parts");
            if (parts.isArray() && !parts.isEmpty()) {
                StringBuilder textBuilder = new StringBuilder();
                for (JsonNode part : parts) {
                    textBuilder.append(part.path("text").asText(""));
                }
                return textBuilder.toString();
            }
        }
        return null;
    }
}
