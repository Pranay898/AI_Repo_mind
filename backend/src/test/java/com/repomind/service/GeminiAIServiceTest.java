package com.repomind.service;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class GeminiAIServiceTest {

    private final GeminiAIService service = new GeminiAIService("", "gemini-3.5-flash-lite");

    @Test
    void prioritizesFlashLiteModelsAboveStandardAndLowQuotaModels() {
        int lite35 = service.scoreModel("gemini-3.5-flash-lite");
        int lite31 = service.scoreModel("gemini-3.1-flash-lite");
        int flash35 = service.scoreModel("gemini-3.5-flash");
        int flash38 = service.scoreModel("gemini-3.8-flash");

        assertTrue(lite35 > lite31);
        assertTrue(lite31 > flash35);
        assertTrue(flash35 > flash38);
    }

    @Test
    void detectsRegionBlockedResponsesAccurately() {
        String blockedBody = """
                {
                  "error": {
                    "code": 400,
                    "message": "User location is not supported for the API use.",
                    "status": "FAILED_PRECONDITION"
                  }
                }
                """;
        assertTrue(service.isLocationBlockedResponse(400, blockedBody));
        assertFalse(service.isLocationBlockedResponse(400, "{\"error\":{\"message\":\"Invalid argument\"}}"));
        assertFalse(service.isLocationBlockedResponse(429, blockedBody));
    }

    @Test
    void cleansModelPrefixCorrectly() {
        assertEquals("gemini-3.5-flash-lite", service.cleanModelName("models/gemini-3.5-flash-lite"));
        assertEquals("gemini-3.5-flash-lite", service.cleanModelName("  gemini-3.5-flash-lite  "));
        assertEquals("", service.cleanModelName(null));
    }

    @Test
    void parsesTextAndTokenUsageMetadata() {
        String json = """
                {
                  "candidates": [
                    { "content": { "parts": [ { "text": "Hello " }, { "text": "Gitly" } ] } }
                  ],
                  "usageMetadata": {
                    "promptTokenCount": 120,
                    "candidatesTokenCount": 45,
                    "totalTokenCount": 165
                  }
                }
                """;
        var res = service.parseInvocationSuccess(json);
        assertEquals("Hello Gitly", res.text);
        assertFalse(res.locationBlocked);
        assertEquals(120, res.promptTokens);
        assertEquals(45, res.completionTokens);
        assertEquals(165, res.totalTokens);
    }
}
