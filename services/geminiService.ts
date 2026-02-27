
import { GoogleGenAI, Modality, HarmCategory, HarmBlockThreshold, Type } from "@google/genai";
import { InputType, ImageType, PostContent, InspirationSource, Platform, PlatformContent, InstagramContent, StrategicGoal } from "../types";
import { brandConfig, getSystemInstruction } from "../config/brandConfig";

// --- CONFIGURATION ---
const aiconfig = {
  safetySettings: [
    { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_NONE },
    { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_NONE },
    { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_NONE },
    { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_NONE },
  ],
};

const buildUserContent = (userInput: string, inputType: InputType, platform: Platform, previousPostText?: string): string => {
    let prompt: string;
    const platformName = platform === 'x' ? 'X (Twitter)' : platform.charAt(0).toUpperCase() + platform.slice(1);

    switch (inputType) {
        case InputType.URL:
            prompt = `A sua tarefa é criar uma publicação para ${platformName} baseada **estritamente** no conteúdo do seguinte URL.
1.  **Leia e compreenda** o artigo no URL fornecido.
2.  **Extraia a ideia mais importante ou um insight surpreendente.**
3.  **Crie a publicação para ${platformName} usando APENAS essa informação.**
Não adicione conhecimento externo. A sua resposta DEVE ser um reflexo fiel do conteúdo do URL.
URL: ${userInput}`;
            break;
        case InputType.FILE:
            prompt = `A sua tarefa é criar uma publicação para ${platformName} baseada **estritamente** no texto extraído de um ficheiro.
1.  **Leia e compreenda** o texto fornecido.
2.  **Extraia a ideia mais importante ou um insight surpreendente.**
3.  **Crie a publicação para ${platformName} usando APENAS essa informação.**
Não adicione conhecimento externo. A sua resposta DEVE ser um reflexo fiel do conteúdo do ficheiro.
Texto do Ficheiro: "${userInput}"`;
            break;
        case InputType.TEXT:
        case InputType.VOICE:
        default:
            prompt = `Use o seu conhecimento para criar uma publicação aprofundada para o ${platformName} sobre o seguinte tópico/ideia. Use o tópico como ponto de partida. Tópico: "${userInput}"`;
            break;
    }

    if (previousPostText) {
        prompt += `\n\n**Instrução Anti-Repetição:**\nEsta é a última publicação que gerou. A sua nova publicação DEVE ser substancialmente diferente no seu ângulo, estrutura e fraseado. Não use o mesmo gancho de abertura ou frases-chave.\n**Publicação Anterior:**\n"${previousPostText}"`;
    }
    
    return prompt;
};

const isInstagramContent = (content: PlatformContent): content is InstagramContent => {
    return typeof content === 'object' && content !== null && 'caption' in content && 'hashtags' in content;
};

const cleanupPotentialUrl = (value: string): string => {
    return value.replace(/[)\],.!?;:]+$/g, '');
};

const normalizeUrl = (rawUrl: string): string | null => {
    const trimmed = cleanupPotentialUrl(rawUrl.trim());
    if (!trimmed) return null;

    try {
        const parsed = new URL(trimmed);
        const hostname = parsed.hostname.toLowerCase().replace(/^www\./, '');
        const pathname = parsed.pathname.replace(/\/+$/, '') || '/';
        return `${hostname}${pathname}${parsed.search}`;
    } catch {
        return null;
    }
};

const extractUrls = (text: string): string[] => {
    const urlRegex = /https?:\/\/[^\s)\]}>,"']+/gi;
    return text.match(urlRegex) ?? [];
};

const buildAllowedUrlSet = (params: {
    userInput: string;
    inputType: InputType;
    ctaLink?: string;
    source?: InspirationSource;
}): Set<string> => {
    const allowedRawUrls = new Set<string>([
        brandConfig.companyUrl,
        ...Object.values(brandConfig.partnerBrands),
    ]);

    if (params.ctaLink) {
        allowedRawUrls.add(params.ctaLink);
    }

    if (params.source?.url) {
        allowedRawUrls.add(params.source.url);
    }

    if (params.inputType === InputType.URL) {
        allowedRawUrls.add(params.userInput);
    }

    const normalizedAllowed = new Set<string>();
    allowedRawUrls.forEach((url) => {
        const normalized = normalizeUrl(url);
        if (normalized) {
            normalizedAllowed.add(normalized);
        }
    });

    return normalizedAllowed;
};

const assertOnlyAllowedUrls = (postContent: PlatformContent, allowedUrls: Set<string>): void => {
    const textToScan = isInstagramContent(postContent)
        ? `${postContent.caption}\n${postContent.hashtags}`
        : postContent;

    const foundUrls = extractUrls(textToScan);
    if (foundUrls.length === 0) {
        return;
    }

    const disallowed = foundUrls.filter((url) => {
        const normalized = normalizeUrl(url);
        return normalized !== null && !allowedUrls.has(normalized);
    });

    if (disallowed.length > 0) {
        throw new Error(`A IA gerou links não autorizados (${disallowed.join(', ')}). Use apenas links válidos e explícitos.`);
    }
};

// --- HELPER FUNCTIONS ---

const generateAiImage = async (imagePrompt: string, ai: GoogleGenAI): Promise<string | null> => {
    try {
       console.log("A gerar imagem de IA com prompt:", imagePrompt);
   
       const imageResponse = await ai.models.generateContent({
           model: 'gemini-2.5-flash-image',
           contents: { parts: [{ text: imagePrompt }] },
           config: { 
               responseModalities: [Modality.IMAGE],
           },
       });
 
       const imagePart = imageResponse.candidates?.[0]?.content?.parts?.find(p => p.inlineData);
       if (imagePart?.inlineData) {
         const base64ImageBytes: string = imagePart.inlineData.data;
         console.log("Imagem de IA gerada com sucesso.");
         return `data:image/png;base64,${base64ImageBytes}`;
       }
       
       console.error("Geração de IA: Nenhum dado de imagem encontrado na resposta do Gemini ou a resposta foi bloqueada.");
       return null;
   } catch(error) {
       console.error("Erro durante a geração de imagem de IA:", error);
       return null;
   }
};

const generateTextFromOcr = async (userInput: string, ai: GoogleGenAI): Promise<PostContent> => {
    const imagePartsJson = userInput.substring('OCR_PDF::'.length);
    const imageParts = JSON.parse(imagePartsJson);
    
    const ocrInstruction = 'Extraia o texto destas páginas de PDF e, em seguida, usando esse conteúdo, escreva uma publicação para o LinkedIn seguindo a persona e as regras fornecidas na instrução do sistema.';
    const contents = { parts: [{ text: ocrInstruction }, ...imageParts] };
    
    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: contents,
        config: { 
            systemInstruction: getSystemInstruction('linkedin', 'thoughtLeadership'),
            temperature: 0.7, 
            ...aiconfig 
        },
    });
    
    return {
        platform: 'linkedin',
        platforms: {
            linkedin: response.text
        },
        imageUrl: null,
    };
}


// --- CORE SERVICE FUNCTION ---

interface GenerateContentParams {
  userInput: string;
  inputType: InputType;
  shouldGenerateImage: boolean;
  platform: Platform;
  strategicGoal: StrategicGoal;
  ctaLink?: string;
  source?: InspirationSource;
  previousPostText?: string;
  uploadedImageBase64?: string;
  enableWebSearch?: boolean;
}

export const generateContent = async (params: GenerateContentParams): Promise<PostContent> => {
    const { 
        userInput, 
        inputType, 
        shouldGenerateImage, 
        platform, 
        strategicGoal,
        ctaLink,
        source, 
        previousPostText, 
        uploadedImageBase64, 
        enableWebSearch 
    } = params;
    const allowedUrls = buildAllowedUrlSet({ userInput, inputType, ctaLink, source });

    if (!process.env.API_KEY) {
        throw new Error("Chave de API não encontrada. Por favor, certifique-se de que está definida nas suas variáveis de ambiente.");
    }
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

    try {
        let textContentResult: Omit<PostContent, 'imageUrl' | 'imageType' | 'source'>;
        let suggestedImagePrompt: string | null = null;

        // Step 1: Generate Text Content
        if (userInput.startsWith('OCR_PDF::')) {
            textContentResult = await generateTextFromOcr(userInput, ai);
            const linkedinText = textContentResult.platforms.linkedin as string;
            assertOnlyAllowedUrls(linkedinText, allowedUrls);
            suggestedImagePrompt = `Uma imagem fotorrealista com iluminação cinematográfica e foco nítido, representando um conceito abstrato relacionado a "${linkedinText.substring(0, 250)}". A imagem deve ter uma estética elegante e minimalista com uma paleta de cores suaves. Não inclua pessoas ou texto na imagem.`;
        } else {
            let researchSummary: string | null = null;
            if ((inputType === InputType.TEXT || inputType === InputType.VOICE) && enableWebSearch) {
                console.log("A iniciar processo de 2 passos: Pesquisa na Web");
                const researchPrompt = `Using Google Search, find the most important themes, key takeaways, and noteworthy details about the following topic. Synthesize this information into a concise summary of 3-4 paragraphs. The summary must be comprehensive and based solely on the search results. Topic: "${userInput}"`;
                const researchResponse = await ai.models.generateContent({
                    model: "gemini-2.5-flash",
                    contents: researchPrompt,
                    config: { tools: [{ googleSearch: {} }], ...aiconfig },
                });
                researchSummary = researchResponse.text;
                console.log("Resumo da pesquisa obtido:", researchSummary);
                if (!researchSummary || researchSummary.trim().length < 20) {
                    throw new Error("A pesquisa na web não encontrou informação suficiente sobre o tópico.");
                }
            }

            const platformName = platform === 'x' ? 'X (Twitter)' : platform.charAt(0).toUpperCase() + platform.slice(1);
            const baseUserContent = researchSummary
                ? `A sua tarefa é criar uma publicação para ${platformName} baseada **estritamente** no seguinte resumo de pesquisa...\nResumo da Pesquisa: "${researchSummary}"`
                : buildUserContent(userInput, inputType, platform, previousPostText);
            
            const modelParts: any[] = [];

            if (uploadedImageBase64) {
                const match = uploadedImageBase64.match(/^data:(image\/\w+);base64,(.*)$/);
                if (match) {
                    modelParts.push({ text: "Use the attached image for visual inspiration when creating the post." });
                    modelParts.push({
                        inlineData: {
                            mimeType: match[1],
                            data: match[2],
                        }
                    });
                }
            }
            modelParts.push({ text: baseUserContent });

            const generationConfig: any = {
                systemInstruction: getSystemInstruction(platform, strategicGoal, ctaLink),
                temperature: 0.7,
                ...aiconfig,
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        postContent: platform === 'instagram' ? {
                            type: Type.OBJECT,
                            properties: {
                                caption: { type: Type.STRING },
                                hashtags: { type: Type.STRING }
                            },
                            required: ['caption', 'hashtags']
                        } : { type: Type.STRING },
                        suggestedImagePrompt: { type: Type.STRING }
                    }
                }
            };
            
            const response = await ai.models.generateContent({
                model: "gemini-2.5-flash",
                contents: { parts: modelParts },
                config: generationConfig,
            });

            const jsonResponse = JSON.parse(response.text);
            if (!jsonResponse || !jsonResponse.postContent) {
                throw new Error("Não foi possível gerar a publicação. A resposta do modelo estava vazia ou inválida.");
            }

            assertOnlyAllowedUrls(jsonResponse.postContent as PlatformContent, allowedUrls);
            
            textContentResult = {
                platform,
                platforms: { [platform]: jsonResponse.postContent }
            };
            suggestedImagePrompt = jsonResponse.suggestedImagePrompt;
        }

        // Step 2: Determine Image
        let finalImageUrl: string | null = null;
        let finalImageType: ImageType | undefined = undefined;

        if (uploadedImageBase64) {
            finalImageUrl = uploadedImageBase64;
            finalImageType = 'uploaded';
        } else if (shouldGenerateImage && suggestedImagePrompt) {
            const aiImageUrl = await generateAiImage(suggestedImagePrompt, ai);
            if (aiImageUrl) {
                finalImageUrl = aiImageUrl;
                finalImageType = 'generated';
            }
        }

        // Step 3: Combine and Return Final Post
        return {
            ...textContentResult,
            source,
            imageUrl: finalImageUrl,
            imageType: finalImageType,
        };

    } catch (error) {
        console.error("Erro ao gerar publicação com a API Gemini:", error);
        if (error instanceof SyntaxError) {
             throw new Error("Não foi possível gerar a publicação. A resposta da IA não era um JSON válido.");
        }
        if (error instanceof Error && (error.message.includes("encontrou informação suficiente") || error.message.includes("links não autorizados"))) {
            throw error;
        }
        throw new Error("Não foi possível gerar a publicação. A API pode estar indisponível ou a chave pode ser inválida.");
    }
};
