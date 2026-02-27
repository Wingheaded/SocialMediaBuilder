const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { getFirestore } = require('firebase-admin/firestore');
const { GoogleGenAI, Type } = require('@google/genai');
const { getSystemInstruction, buildUserContent } = require('./prompts/tracosInteriores');
const { requireAuth, verifyWorkspaceMembership } = require('./auth/workspaceAuth');
const { createRequestContext, logInfo, logError, ERROR_CATEGORY } = require('./observability/logger');

let _ai;

function getApiKey() {
    return process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || process.env.API_KEY || '';
}

function getAI() {
    if (!_ai) {
        const apiKey = getApiKey();
        if (!apiKey) {
            throw new HttpsError(
                'failed-precondition',
                'Gemini API key is missing on the backend. Set GEMINI_API_KEY (or GOOGLE_API_KEY) in Cloud Functions environment.'
            );
        }
        _ai = new GoogleGenAI({ apiKey });
    }
    return _ai;
}

// Helper: extract JSON from unstructured model text (for web-search mode)
function extractJsonFromText(text) {
    // Try parsing directly first
    try { return JSON.parse(text); } catch (_) { /* continue */ }

    // Try to extract from ```json ... ``` blocks
    const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (fenced) {
        try { return JSON.parse(fenced[1].trim()); } catch (_) { /* continue */ }
    }

    // Try to find first { ... } block
    const braceStart = text.indexOf('{');
    const braceEnd = text.lastIndexOf('}');
    if (braceStart !== -1 && braceEnd > braceStart) {
        try { return JSON.parse(text.substring(braceStart, braceEnd + 1)); } catch (_) { /* continue */ }
    }

    return null;
}

exports.generateAIContent = onCall(async (request) => {
    // 1. Auth Validation
    requireAuth(request);

    const db = getFirestore();
    const {
        workspaceId, platform, strategicGoal, inputType, content,
        ctaLink, enableWebSearch, previousPostText, uploadedImageBase64
    } = request.data;
    const uid = request.auth.uid;
    const ctx = createRequestContext('generateAIContent', uid, workspaceId, request.rawRequest?.id);

    logInfo(ctx, 'request_start', { platform, strategicGoal, inputType });

    // 2. Workspace & Role Validation
    await verifyWorkspaceMembership(db, uid, workspaceId);

    // 3. Schema & Data Validation
    if (!platform || !content) {
        logError(ctx, 'validation_failed', 'Missing required fields: platform, content', ERROR_CATEGORY.VALIDATION);
        throw new HttpsError('invalid-argument', 'Missing required fields: platform, content');
    }

    // 4. Gemini Call — using Traços Interiores persona
    try {
        const startTime = Date.now();
        const isOcrPdf = typeof content === 'string' && content.startsWith('OCR_PDF::');
        logInfo(ctx, 'prompt_build', { isOcrPdf, enableWebSearch });

        // --- Tools ---
        let tools = [];
        if (enableWebSearch && !isOcrPdf) {
            tools = [{ googleSearch: {} }];
        }

        // --- Build model input parts ---
        const modelParts = [];

        if (isOcrPdf) {
            // ========== OCR / PDF path ==========
            const rawPayload = content.substring('OCR_PDF::'.length);
            let imageParts;
            try {
                imageParts = JSON.parse(rawPayload);
            } catch (parseErr) {
                logError(ctx, 'ocr_parse_failed', parseErr, ERROR_CATEGORY.VALIDATION);
                throw new HttpsError('invalid-argument', 'OCR payload is not valid JSON.');
            }

            if (!Array.isArray(imageParts) || imageParts.length === 0) {
                logError(ctx, 'ocr_empty_payload', 'Empty image parts array', ERROR_CATEGORY.VALIDATION);
                throw new HttpsError('invalid-argument', 'OCR payload must be a non-empty array of image parts.');
            }

            const platformName = platform === 'x'
                ? 'X (Twitter)'
                : platform.charAt(0).toUpperCase() + platform.slice(1);

            const ocrInstruction = `Extraia o texto destas páginas de PDF e, em seguida, usando esse conteúdo, escreva uma publicação para o ${platformName} seguindo a persona e as regras fornecidas na instrução do sistema.`;

            modelParts.push({ text: ocrInstruction });
            for (const part of imageParts) {
                if (part && part.inlineData && part.inlineData.mimeType && part.inlineData.data) {
                    modelParts.push(part);
                }
            }
            logInfo(ctx, 'ocr_pages_attached', { pageCount: imageParts.length });
        } else {
            // ========== Standard text / URL / voice / file path ==========
            const userPrompt = buildUserContent(content, inputType, platform, previousPostText);

            if (uploadedImageBase64) {
                const match = uploadedImageBase64.match(/^data:(image\/\w+);base64,(.*)$/);
                if (match) {
                    modelParts.push({ text: 'Use the attached image for visual inspiration when creating the post.' });
                    modelParts.push({
                        inlineData: {
                            mimeType: match[1],
                            data: match[2],
                        }
                    });
                }
            }

            modelParts.push({ text: userPrompt });
        }

        // --- Response schema (Instagram returns structured caption + hashtags) ---
        const postContentSchema = platform === 'instagram'
            ? {
                type: Type.OBJECT,
                properties: {
                    caption: { type: Type.STRING, description: 'The Instagram caption text.' },
                    hashtags: { type: Type.STRING, description: 'A string of 10-15 relevant hashtags.' }
                },
                required: ['caption', 'hashtags']
            }
            : { type: Type.STRING, description: 'The raw text body of the generated social media post.' };

        const responseSchema = {
            type: Type.OBJECT,
            properties: {
                postContent: postContentSchema,
                suggestedImagePrompt: {
                    type: Type.STRING,
                    description: 'A detailed image generation prompt complementing the post text.'
                }
            },
            required: ['postContent']
        };

        // --- System instruction from Traços persona ---
        const systemInstruction = getSystemInstruction(platform, strategicGoal, ctaLink);

        const useWebSearch = tools.length > 0;

        // NOTE: Gemini does NOT support googleSearch tool + responseMimeType:'application/json'
        // together (returns INVALID_ARGUMENT). When web search is enabled, we use text mode
        // and parse JSON from the response text manually.
        const generationConfig = {
            systemInstruction: systemInstruction,
            temperature: 0.7
        };

        if (!useWebSearch) {
            // Structured JSON output — only when NOT using tools
            generationConfig.responseMimeType = 'application/json';
            generationConfig.responseSchema = responseSchema;
        } else {
            // Web search mode — tools enabled, no JSON schema
            generationConfig.tools = tools;
        }

        // --- Make the Gemini call (with fallback if web search fails) ---
        let response;
        let usedWebSearch = useWebSearch;

        try {
            response = await getAI().models.generateContent({
                model: 'gemini-2.5-flash',
                contents: { parts: modelParts },
                config: generationConfig
            });
        } catch (webSearchError) {
            if (useWebSearch) {
                // Fallback: retry without web search, using structured JSON output
                logInfo(ctx, 'web_search_fallback', {
                    reason: webSearchError.message || 'Web search tool failed',
                });
                usedWebSearch = false;
                const fallbackConfig = {
                    systemInstruction: systemInstruction,
                    responseMimeType: 'application/json',
                    responseSchema: responseSchema,
                    temperature: 0.7
                };
                response = await getAI().models.generateContent({
                    model: 'gemini-2.5-flash',
                    contents: { parts: modelParts },
                    config: fallbackConfig
                });
            } else {
                throw webSearchError;
            }
        }

        const latencyMs = Date.now() - startTime;

        // --- Parse response safely ---
        let result;
        try {
            const responseText = typeof response.text === 'function'
                ? response.text()
                : response.text;

            if (!responseText || typeof responseText !== 'string') {
                logError(ctx, 'response_text_missing', 'Model returned empty/non-string response text', ERROR_CATEGORY.PARSE);
                throw new HttpsError('internal', 'AI response was empty. Please try again.');
            }

            if (usedWebSearch) {
                // Web search mode returns plain text — extract JSON manually
                result = extractJsonFromText(responseText);
                if (!result) {
                    logError(ctx, 'web_search_json_extract_failed', 'Could not extract JSON from web search response', ERROR_CATEGORY.PARSE);
                    throw new HttpsError('internal', 'AI response could not be parsed. Please try again.');
                }
            } else {
                result = JSON.parse(responseText);
            }
        } catch (parseError) {
            if (parseError instanceof HttpsError) {
                throw parseError;
            }
            logError(ctx, 'response_parse_failed', parseError, ERROR_CATEGORY.PARSE);
            throw new HttpsError('internal', 'AI response was not valid JSON. Please try again.');
        }

        if (!result || !result.postContent) {
            logError(ctx, 'response_empty', 'Missing postContent in parsed result', ERROR_CATEGORY.PARSE);
            throw new HttpsError('internal', 'AI response was empty or missing postContent. Please try again.');
        }

        logInfo(ctx, 'generation_ok', {
            latencyMs,
            model: 'gemini-2.5-flash',
            hasImagePrompt: !!result.suggestedImagePrompt,
            isOcrPdf,
            usedWebSearch,
        });

        // 5. Structure payload back to client
        return {
            postContent: result.postContent,
            suggestedImagePrompt: result.suggestedImagePrompt || null,
            trace: {
                model: 'gemini-2.5-flash',
                latencyMs,
                requestId: ctx.rid,
                webSearchUsed: usedWebSearch,
            }
        };

    } catch (error) {
        // Re-throw HttpsError instances (auth, validation, parse errors)
        if (error instanceof HttpsError) {
            throw error;
        }
        logError(ctx, 'provider_error', error, ERROR_CATEGORY.PROVIDER);
        throw new HttpsError('internal', 'Failed to generate content due to an internal AI error.');
    }
});
