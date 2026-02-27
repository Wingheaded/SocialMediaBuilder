const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { getFirestore } = require('firebase-admin/firestore');
const { getStorage } = require('firebase-admin/storage');
const { GoogleGenAI } = require('@google/genai');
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

/**
 * Uploads raw image bytes to Firebase Storage and returns a publicly-accessible download URL.
 * Uses the project's default bucket (no hardcoded bucket name).
 */
async function uploadImageToStorage(workspaceId, uid, imageBuffer, mimeType, ctx) {
    // Use the default bucket — getStorage().bucket() with no args resolves to
    // the project's default Storage bucket automatically.
    const bucket = getStorage().bucket();
    const timestamp = Date.now();
    const extension = mimeType === 'image/png' ? 'png' : 'jpg';
    const filePath = `workspaces/${workspaceId}/aigenerated/${uid}_${timestamp}.${extension}`;

    const file = bucket.file(filePath);
    try {
        await file.save(imageBuffer, {
            metadata: {
                contentType: mimeType,
                metadata: {
                    generatedBy: uid,
                    workspaceId: workspaceId,
                },
            },
            public: true,
        });
    } catch (storageError) {
        const errMsg = storageError.message || String(storageError);
        logError(ctx, 'storage_upload_failed', {
            message: errMsg,
            bucket: bucket.name,
            filePath,
        }, ERROR_CATEGORY.STORAGE);
        throw new HttpsError('internal', `Failed to upload generated image to storage. Bucket: ${bucket.name}. Error: ${errMsg}`);
    }

    const publicUrl = `https://storage.googleapis.com/${bucket.name}/${filePath}`;
    logInfo(ctx, 'storage_upload_ok', { filePath, publicUrl });
    return publicUrl;
}

/**
 * Gemini native image generation via generateContent.
 * Uses gemini-2.5-flash-image — the recommended model for image generation.
 */
const GEMINI_IMAGE_MODEL = 'gemini-2.5-flash-image';
const MAX_RETRIES = 2;
const RETRY_DELAY_MS = 12000; // 12 seconds (API suggests ~9s)

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

async function generateWithGemini(ai, prompt, ctx) {
    for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
        try {
            logInfo(ctx, 'gemini_image_attempt', { model: GEMINI_IMAGE_MODEL, attempt });

            const response = await ai.models.generateContent({
                model: GEMINI_IMAGE_MODEL,
                contents: prompt,
                config: {
                    responseModalities: ['IMAGE', 'TEXT'],
                },
            });

            // Extract image from response parts
            if (response.candidates && response.candidates[0] && response.candidates[0].content) {
                for (const part of response.candidates[0].content.parts) {
                    if (part.inlineData && part.inlineData.data) {
                        return {
                            imageBytes: part.inlineData.data,
                            mimeType: part.inlineData.mimeType || 'image/png',
                            model: GEMINI_IMAGE_MODEL,
                        };
                    }
                }
            }

            // Model responded but had no image
            logInfo(ctx, 'gemini_image_no_data', { model: GEMINI_IMAGE_MODEL, attempt });
            throw new Error(`${GEMINI_IMAGE_MODEL} returned no image data`);

        } catch (err) {
            const msg = err.message || String(err);

            // Rate limit / quota error — wait and retry
            if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED') || msg.includes('quota')) {
                if (attempt < MAX_RETRIES - 1) {
                    logInfo(ctx, 'gemini_image_rate_limited_retry', {
                        model: GEMINI_IMAGE_MODEL,
                        attempt,
                        retryInMs: RETRY_DELAY_MS,
                    });
                    await sleep(RETRY_DELAY_MS);
                    continue;
                }
                // Last attempt — throw with clear quota message
                logInfo(ctx, 'gemini_image_rate_limited_exhausted', { model: GEMINI_IMAGE_MODEL, attempt });
                throw new HttpsError('resource-exhausted',
                    'Image generation quota exceeded. The free tier has limited image generation capacity. Please wait 1-2 minutes and try again, or upgrade your API plan.');
            }

            // Other error — throw
            logError(ctx, 'gemini_image_error', {
                model: GEMINI_IMAGE_MODEL,
                attempt,
                message: msg,
            }, ERROR_CATEGORY.PROVIDER);
            throw err;
        }
    }

    throw new Error('Gemini image generation exhausted all retries');
}

exports.generateAIImage = onCall(async (request) => {
    // 1. Auth Validation
    requireAuth(request);

    const db = getFirestore();
    const { workspaceId, prompt } = request.data;
    const uid = request.auth.uid;
    const ctx = createRequestContext('generateAIImage', uid, workspaceId, request.rawRequest?.id);

    logInfo(ctx, 'request_start', { promptLength: prompt?.length || 0 });

    // 2. Workspace & Role Validation
    await verifyWorkspaceMembership(db, uid, workspaceId);

    // 3. Schema Data Validation
    if (!prompt) {
        logError(ctx, 'validation_failed', 'Missing required fields: prompt', ERROR_CATEGORY.VALIDATION);
        throw new HttpsError('invalid-argument', 'Missing required fields: prompt');
    }

    // 4. Generate image using Gemini native image generation
    const startTime = Date.now();
    let imageResult = null;

    try {
        imageResult = await generateWithGemini(getAI(), prompt, ctx);
    } catch (geminiError) {
        // Re-throw HttpsError directly (quota errors, etc.)
        if (geminiError instanceof HttpsError) throw geminiError;

        const msg = geminiError.message || String(geminiError);
        logError(ctx, 'image_generation_failed', { message: msg }, ERROR_CATEGORY.PROVIDER);

        if (msg.includes('PERMISSION_DENIED') || msg.includes('403')) {
            throw new HttpsError('permission-denied',
                'Image generation is not enabled for this API key. Please check billing and API access.');
        }

        throw new HttpsError('internal',
            `Image generation failed: ${msg}`);
    }

    // 5. Upload to Firebase Storage
    try {
        const latencyMs = Date.now() - startTime;
        const imageBuffer = Buffer.from(imageResult.imageBytes, 'base64');
        const imageUrl = await uploadImageToStorage(workspaceId, uid, imageBuffer, imageResult.mimeType, ctx);

        logInfo(ctx, 'generation_ok', {
            latencyMs,
            model: imageResult.model,
            imageUrl,
        });

        // 6. Return Storage URL to client
        return {
            imageUrl: imageUrl,
            mimeType: imageResult.mimeType,
            trace: {
                model: imageResult.model,
                latencyMs,
                requestId: ctx.rid,
            }
        };

    } catch (error) {
        if (error instanceof HttpsError) throw error;
        const msg = error.message || String(error);
        logError(ctx, 'post_generation_error', { message: msg }, ERROR_CATEGORY.PROVIDER);
        throw new HttpsError('internal', `Failed to process generated image: ${msg}`);
    }
});
