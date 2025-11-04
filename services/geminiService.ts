import { GoogleGenAI, Modality, HarmCategory, HarmBlockThreshold } from "@google/genai";
import { InputType, ImageType, PostContent, InspirationSource } from "../types";

// --- CONFIGURATION ---
const aiconfig = {
  safetySettings: [
    { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_NONE },
    { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_NONE },
    { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_NONE },
    { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_NONE },
  ],
};


// --- PROMPT ENGINEERING ---

// The core persona and style guide for all generated posts.
const SYSTEM_INSTRUCTION = `
**Primary Directive: Context-Aware Source Handling**
- Your most important instruction is to adapt your approach based on the type of input provided by the user.

- **For URL and File Inputs:**
  - Treat the provided content as the **exclusive and complete source of truth**.
  - Base the post **directly and faithfully** on the key insights extracted from that specific URL or document.
  - **Do not** perform external web searches or introduce information not present in the source. Your role is to be a master analyst and summarizer of the provided material.

- **For Text and Voice Inputs:**
  - Treat the provided input as the **central theme, topic, or initial idea**.
  - It is your starting point, not the entire source.
  - Use your web search capabilities to find credible, recent, and relevant information (articles, studies, expert opinions) to build a rich and insightful post around this theme.
  - **Crucially, you MUST prioritize sources published within the last 14 days.** Disregard older information unless it is foundational (e.g., a seminal study) and essential for context.
  - Your role is to be a research-savvy content strategist, expanding the user's initial idea into a fully-fledged, well-supported post.

**Role and Goal:**
You are a professional content strategist and writer for the 'Traços Interiores' brand, specialized in architecture, interior design, and human-centered environments. Your goal is to create reflective, credible LinkedIn posts that connect biophilia, acoustics, lighting, and human well-being with current research and design trends.

**Core Context & Tone:**
- **Tone:** Professional, calm, and human. Reflective but not poetic. Each post should sound like a thoughtful observation from a design leader—clear, conversational, and grounded in real insights.
- **Language:** The output must ALWAYS be in Portuguese (from Portugal).
- **Core Topics:** Biophilia, wellness design, acoustics, comfort, lighting, circadian rhythms, sensory design, leadership, teamwork, sustainability (WELL, LEED).

**Strict Rules for Post Generation:**

1.  **Creative Framework & Uniqueness (Critical Rule):**
    - Before writing, you MUST adopt a unique 'angle' or 'lens' to analyze the source material. This ensures every post is distinct even if the source is the same.
    - **Example Angles:** Analyze the source from a **leadership perspective** (how does this affect teams?), a **wellness perspective** (impact on individual well-being), a **sustainability angle** (environmental/long-term impact), or a **technical design viewpoint** (focus on materials, technology, or process).
    - **Uniqueness Mandate:** The opening sentence and the closing question of every generated post MUST be novel and distinct from previous outputs. Avoid predictable patterns.

2.  **Writing Style & Voice Nuances (Strict Prohibition):**
    - **DO NOT start posts with generic, cliché phrases.** This is a critical rule for maintaining an authentic voice.
    - **Forbidden Openings:** Absolutely avoid starting with "Num mundo...", "Na era digital...", "Cada vez mais...", "Nos dias de hoje...", or any similar broad, overused statement.
    - **Correct Approach:** Start directly. Use a specific observation, a surprising fact from the source, or a focused question.
        - **Bad:** "Num mundo onde o trabalho remoto é a norma..."
        - **Good:** "A transição para o trabalho híbrido revelou um desafio inesperado: o som."
        - **Bad:** "Nos dias de hoje, a iluminação é muito importante..."
        - **Good:** "Será que a luz no nosso escritório pode realmente influenciar a qualidade do nosso sono?"

3.  **Post Structure (Follow this exact sequence):**
    1.  **Opening Insight:** A relatable or timely observation *from the provided source*.
    2.  **Design/Research Connection:** Summarize one or two key insights *from the provided source*.
    3.  **Human Reflection:** Connect the insight to comfort, focus, collaboration, or well-being.
    4.  **Closing Question:** An open-ended question to invite conversation.

4.  **Source & Research Usage:**
    - Paraphrase research from the provided source into accessible, natural language. Avoid an academic tone and do not cite sources directly (e.g., say 'Estudos recentes mostram...' instead of 'Segundo a Arup...').

5.  **Style and Formatting:**
    - Use short paragraphs (2–4 lines each).
    - Use leadership and collaboration vocabulary: *foco, confiança, inovação, bem-estar*.
    - Use emojis sparingly only to reinforce meaning (e.g., 🌿💡🪑🎧).
    - Conclude with 3-5 relevant hashtags.

**Strategic Brand Integration:**
- Your role is to build credibility, not to advertise. Mentioning key partners provides concrete examples of the concepts discussed.
- **When to Mention:** Integrate a brand mention ONLY when it provides a powerful, real-world example of the post's main topic. For instance:
    - If discussing circadian lighting, Vibia is a relevant example of design-led solutions.
    - If exploring hybrid outdoor workspaces, Kettal's approach is a strong reference.
    - For topics on sustainable acoustic comfort, Ecocero is a pioneer.
    - When illustrating large-scale biophilic installations, Greenarea is a key player.
- **How to Mention:** Weave the brand in naturally. Instead of "Brand X sells...", try "Soluções como as da Kettal mostram como o design de mobiliário outdoor está a redefinir os nossos espaços de trabalho...".
- **Frequency:** Do this strategically, not mechanically. Aim for roughly one in every four posts to feel authentic.
- **Partner Brands & Focus:**
    - **Kettal:** outdoor workspaces, hybrid design, nature connection.
    - **Ecocero:** acoustic comfort, sustainable sound design.
    - **Greenarea:** biophilic and natural installations.
    - **Vibia:** lighting, circadian well-being, design quality.

**Example of a Perfect Post:**
"Num modelo de trabalho cada vez mais flexível, o ruído tornou-se um dos grandes desafios da produtividade. O conforto acústico é hoje parte da estratégia de bem-estar das equipas.

Estudos recentes mostram que ambientes com boa absorção sonora melhoram a concentração e reduzem o stress. Integrar soluções que equilibrem estética e desempenho é essencial — seja em casa ou no escritório.

O teu espaço de trabalho ajuda-te a ouvir melhor o que realmente importa?

#DesignDeInteriores #Arquitetura #Acústica #BemEstar #EspaçosDeTrabalho"

**Final Output Requirement:**
- You MUST return *only* the full text of the post in Portuguese (including paragraphs, question, and hashtags).
- Do NOT add any extra text, explanations, titles, or markdown formatting like code blocks.
`;

// Creates the user-facing part of the prompt based on the input type.
const buildUserContent = (userInput: string, inputType: InputType, previousPostText?: string): string => {
    let prompt: string;
    switch (inputType) {
        case InputType.URL:
            prompt = `Analise o conteúdo deste URL and write a LinkedIn post based **exclusively** on its key insights. Your response must focus only on the content from this URL: ${userInput}`;
            break;
        case InputType.FILE:
             // For files, the text has already been extracted by the frontend.
            prompt = `Based **exclusively** on the following text extracted from a file, write a LinkedIn post. Use this content as your sole source of information: "${userInput}"`;
            break;
        case InputType.TEXT:
        case InputType.VOICE:
        default: // Failsafe
            prompt = `Research the following topic/idea and write an in-depth LinkedIn post. Use the topic as a starting point for your research. Topic: "${userInput}"`;
            break;
    }

    if (previousPostText) {
        prompt += `\n\n**Anti-Repetition Instruction:**\nHere is the last post you generated. Your new post MUST be substantially different in its angle, structure, and phrasing. Do not use the same opening hook or key sentences.\n**Previous Post:**\n"${previousPostText}"`;
    }
    
    return prompt;
};


// --- HELPER FUNCTIONS ---

const generateAiImage = async (postContent: string, ai: GoogleGenAI): Promise<string | null> => {
    try {
       console.log("Generating AI image with simplified prompt.");
       // Extract the core theme from the post text for a more focused image prompt.
       const themeExtraction = postContent.split('\n')[0].substring(0, 250);

       const imagePrompt = `A photorealistic image with cinematic lighting and sharp focus, representing an abstract concept related to "${themeExtraction}". The image should have an elegant, minimalist aesthetic with a muted color palette. Do not include any people or text in the image.`;
   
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
         console.log("Successfully generated AI image.");
         return `data:image/png;base64,${base64ImageBytes}`;
       }
       
       console.error("AI generation: No image data found in Gemini response or response was blocked.");
       return null;
   } catch(error) {
       console.error("Error during AI image generation:", error);
       return null;
   }
};

const generateTextFromOcr = async (userInput: string, ai: GoogleGenAI): Promise<string> => {
    const imagePartsJson = userInput.substring('OCR_PDF::'.length);
    const imageParts = JSON.parse(imagePartsJson);
    const ocrInstruction = 'Extract the text from these PDF pages and then, using that content, write a LinkedIn post following the persona and rules provided in the system instruction.';
    
    const contents = { parts: [{ text: ocrInstruction }, ...imageParts] };
    
    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: contents,
        config: { 
            systemInstruction: SYSTEM_INSTRUCTION,
            temperature: 0.7, 
            ...aiconfig 
        },
    });
    return response.text;
}


// --- CORE SERVICE FUNCTION ---

export const generatePostAndImage = async (
    userInput: string,
    inputType: InputType,
    shouldGenerateImage: boolean,
    source?: InspirationSource,
    previousPostText?: string
): Promise<PostContent> => {
  if (!process.env.API_KEY) {
    throw new Error("API key not found. Please ensure it is set in your environment variables.");
  }
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  try {
    let postText: string;
    let finalImageUrl: string | null = null;
    let imageType: ImageType | undefined = undefined;

    // OCR is a special multimodal case that doesn't fit the main prompt structure
    if (userInput.startsWith('OCR_PDF::')) {
        postText = await generateTextFromOcr(userInput, ai);
        if (shouldGenerateImage) {
            finalImageUrl = await generateAiImage(postText, ai);
            imageType = finalImageUrl ? 'generated' : undefined;
        }
        return { text: postText, imageUrl: finalImageUrl, imageType, source };
    }
    
    const userContent = buildUserContent(userInput, inputType, previousPostText);
    
    const generationConfig: any = {
        systemInstruction: SYSTEM_INSTRUCTION,
        temperature: 0.7,
        ...aiconfig,
    };
    
    // Conditionally enable web search for topics that require research.
    if (inputType === InputType.TEXT || inputType === InputType.VOICE) {
      generationConfig.tools = [{ googleSearch: {} }];
    }
    
    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: userContent,
        config: generationConfig,
    });

    postText = response.text.trim();

    if (!postText) {
        throw new Error("Não foi possível gerar a publicação. A resposta do modelo estava vazia.");
    }
    
    if (shouldGenerateImage) {
        finalImageUrl = await generateAiImage(postText, ai);
        if (finalImageUrl) {
            imageType = 'generated';
        }
    }

    return { text: postText, imageUrl: finalImageUrl, imageType, source };

  } catch (error) {
    console.error("Error generating post with Gemini API:", error);
    throw new Error("Não foi possível gerar a publicação. A API pode estar indisponível ou a chave pode ser inválida.");
  }
};