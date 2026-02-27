const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { getFirestore } = require('firebase-admin/firestore');
const { GoogleGenAI, Type } = require('@google/genai');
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

// Helper: extract JSON from unstructured model text
function extractJsonFromText(text) {
    try { return JSON.parse(text); } catch (_) { /* continue */ }
    const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (fenced) {
        try { return JSON.parse(fenced[1].trim()); } catch (_) { /* continue */ }
    }
    const braceStart = text.indexOf('[');
    const braceEnd = text.lastIndexOf(']');
    if (braceStart !== -1 && braceEnd > braceStart) {
        try { return JSON.parse(text.substring(braceStart, braceEnd + 1)); } catch (_) { /* continue */ }
    }
    return null;
}

exports.generateInspirationSources = onCall(async (request) => {
    requireAuth(request);

    const db = getFirestore();
    const { workspaceId } = request.data;
    const uid = request.auth.uid;
    const ctx = createRequestContext('generateInspirationSources', uid, workspaceId, request.rawRequest?.id);

    logInfo(ctx, 'request_start', {});

    await verifyWorkspaceMembership(db, uid, workspaceId);

    try {
        const startTime = Date.now();

        // Specific topics requested by the user
        const topics = [
            "Iluminação",
            "Acústica",
            "Arquitetura",
            "Biofilia",
            "Design de Interiores",
            "Mobiliário de interior",
            "Mobiliário de exterior",
            "Design",
            "Liderança",
            "Ergonomia e design",
            "Curadoria de marcas",
            "Ambiente",
            "Design sustentável"
        ];

        // Pick 4 random topics to search for to ensure variety
        const shuffledTopics = topics.sort(() => 0.5 - Math.random()).slice(0, 4);
        const topicsString = shuffledTopics.join(', ');

        const prompt = `
            Você é um assistente especializado em pesquisar artigos e notícias recentes sobre design, arquitetura e bem-estar.
            Sua tarefa é usar a Pesquisa do Google para encontrar **4 artigos, notícias ou referências de fontes confiáveis** publicadas nos ÚLTIMOS 2 MESES restritamente (máximo 60 dias).

            Por favor, encontre 1 artigo recente e bem datado para cada um destes 4 tópicos:
            ${topicsString}

            Você deve APENAS retornar a resposta no formato JSON exato abaixo. Não adicione nenhum prefixo como "Aqui estão...", nem blocos \`\`\`json. Apenas retorne a array pura de objetos JSON e CUMPRA restritamente o formato.

            Formato exigido:
            [
              {
                "title": "Título exato do artigo (Mês Arquivo Ex: Fev 2026)",
                "url": "https://url-absoluto-e-verificavel-da-fonte",
                "publication": "Nome da Revista ou Publicação",
                "category": "NOME DO TOPICO EM MAIUSCULO"
              },
              ...
            ]
        `;

        const generationConfig = {
            temperature: 0.7,
            tools: [{ googleSearch: {} }] // Enable Google Web Search grounding
        };

        const response = await getAI().models.generateContent({
            model: 'gemini-2.5-flash',
            contents: { role: 'user', parts: [{ text: prompt }] },
            config: generationConfig
        });

        const latencyMs = Date.now() - startTime;
        const responseText = typeof response.text === 'function' ? response.text() : response.text;

        if (!responseText || typeof responseText !== 'string') {
            logError(ctx, 'response_text_missing', 'Model returned empty/non-string response text', ERROR_CATEGORY.PARSE);
            throw new HttpsError('internal', 'AI response was empty.');
        }

        const result = extractJsonFromText(responseText);

        if (!result || !Array.isArray(result) || result.length === 0) {
            logError(ctx, 'web_search_json_extract_failed', 'Could not extract JSON array from web search response', ERROR_CATEGORY.PARSE);
            throw new HttpsError('internal', 'AI response could not be parsed as a JSON array.');
        }

        logInfo(ctx, 'generation_ok', {
            latencyMs,
            model: 'gemini-2.5-flash',
            itemsFound: result.length,
            topicsRequested: topicsString
        });

        return {
            sources: result,
            trace: {
                model: 'gemini-2.5-flash',
                latencyMs,
                requestId: ctx.rid,
                webSearchUsed: true,
            }
        };

    } catch (error) {
        if (error instanceof HttpsError) {
            throw error;
        }
        logError(ctx, 'provider_error', error, ERROR_CATEGORY.PROVIDER);
        throw new HttpsError('internal', 'Failed to generate inspiration sources due to an internal AI error.');
    }
});
