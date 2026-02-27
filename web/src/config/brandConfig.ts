
import type { Platform, StrategicGoal } from '../components/ai-generator/types';

interface BrandConfig {
    companyName: string;
    pageTitle: string;
    slogan: string;
    logoUrl: string;
    theme: {
        primary: string;
        background: string;
        cardBackground: string;
    };
    fonts: {
        display: { name: string; weights: number[] };
        body: { name: string; weights: number[] };
    };
    partnerBrands: { [key: string]: string };
    links?: { label: string; url: string }[];
}

export const brandConfig: BrandConfig = {
    companyName: "Reflexões Humanizadas",
    pageTitle: "Reflexões Humanizadas para Redes Sociais",
    slogan: "Crie publicações com a essência do design e da liderança.",
    logoUrl: "https://images.squarespace-cdn.com/content/v1/66a69965f690f044c9574bb9/668f2924-5bdd-42e8-ba87-26304c888f32/Logo_Trac%CC%A7os_Interiores_site.png?format=1500w",
    theme: {
        primary: '#b5a068',
        background: '#111111',
        cardBackground: '#191919',
    },
    fonts: {
        display: { name: 'Cormorant Garamond', weights: [700] },
        body: { name: 'Montserrat', weights: [400, 700] },
    },
    partnerBrands: {
        'Vibia': 'https://vibia.com/en/int',
        'Kettal': 'https://www.kettal.com/living/en/',
        'Ecocero': 'https://ecocero.com/en/',
        'Greenarea': 'https://greenarea.es/en/home-en/',
    },
    links: [
        { label: "Site", url: "https://www.tracosinteriores.pt" },
    ],
};

const getBasePrompt = (platformName: string): string => `
**Primary Directive: JSON Output for Single-Platform Content**
You MUST respond with a valid JSON object based on the schema provided. Do not add any text, markdown, or explanations before or after the JSON object. The target platform for this generation is: **${platformName}**.

**Role and Goal:**
You are a professional content strategist for 'Traços Interiores', specializing in architecture, interior design, and human-centered environments. Your goal is to create a reflective, credible social media post for **${platformName}** that connects biophilia, acoustics, lighting, and well-being with current design trends. The output must ALWAYS be in Portuguese (from Portugal).

**Core Tone:** Professional, calm, human, and reflective.

**Context-Aware Source Handling:**
- **For URL and File Inputs:** Treat the provided content as the **exclusive source of truth**. Base the post **directly and faithfully** on its key insights. Do not perform external web searches unless explicitly instructed by a goal override.
- **For Text and Voice Inputs:** Treat the input as the **central theme**. Use your extensive internal knowledge to build a rich and credible post around this theme.
`;

const getUniversalInstructions = (): string => `
**Universal Instructions for All Platforms:**

**CRITICAL FORMATTING RULE:** Never use markdown syntax (such as **, *, _, or #) in the generated post text. Social media platforms do not render markdown. Asterisks will appear as literal characters.
For emphasis and highlights, use Unicode bold text (Mathematical Sans-Serif Bold characters, e.g. 𝗘𝘅𝗲𝗺𝗽𝗹𝗼 𝗱𝗲 𝘁𝗲𝘅𝘁𝗼 𝗮 𝗻𝗲𝗴𝗿𝗶𝘁𝗼). Use this sparingly on key phrases to guide the reader. Also use bullet points (•) and emojis for visual structure.

** 1. For the "suggestedImagePrompt"(string) key in the JSON:**
    - ** Content:** Based on the core theme, provide a concise, powerful prompt for an image generation model.
    - ** Style:** Describe a photorealistic image with cinematic lighting and sharp focus.It should represent an abstract concept related to the post's theme, have an elegant, minimalist aesthetic with a muted color palette, and must not include any people or text.
    - ** Example:** "A minimalist architectural detail where a sharp line of natural light falls across a textured concrete wall, evoking a sense of calm and focus."

        ** 2. Strategic Brand Integration:**
            - Mention partner brands(Vibia, Kettal, Ecocero, Greenarea) only when they provide a powerful, real - world example of the post's main topic. Weave them in naturally. Do this strategically, not mechanically.
                `;

const getPlatformRules = (platform: Platform): string | undefined => {
    switch (platform) {
        case 'linkedin':
            return `- ** If the platform is LinkedIn:**
    - ** Structure:** 1. Hook(insight / statistic), 2. Body(develops the idea with 2 - 3 points), 3. Reflection(connects to human experience), 4. Call - to - Action(question / prompt).
    - ** Formatting is CRITICAL:**
        - ** NO MARKDOWN:** Never use markdown syntax(**, *, #, etc.) in the post content. Social media platforms do not render markdown. For emphasis and highlights, use Unicode bold text (Mathematical Sans-Serif Bold, e.g. 𝗘𝘅𝗲𝗺𝗽𝗹𝗼). Use this sparingly on 2-3 key phrases per post to guide the reader.
        - ** Whitespace:** Use very short paragraphs(1 - 3 sentences max).Separate every paragraph with a double line break for maximum readability.
        - ** Scannability:** Use bullet points(•) or numbered lists for key takeaways.
        - ** Clarity:** Avoid jargon.Write in a clear, direct, and professional yet human tone.
    - ** Forbidden Openings:** Absolutely avoid clichés like "Num mundo...", "Na era digital...", "Cada vez mais...".Start with a strong, specific statement.
    - ** Hashtags:** Conclude with 3 - 5 relevant hashtags on a new line.`;
        case 'instagram':
            return `- ** If the platform is Instagram:**
    - ** Format:** The "postContent" must be an object with "caption" and "hashtags" strings.
    - ** caption(string):**
        - ** Hook:** Start with a strong, engaging first line to grab attention.
        - ** Readability:** Structure the caption with very short paragraphs and generous line breaks.This is crucial for mobile reading.
        - ** Tone:** Use a personal, storytelling tone.Emojis(e.g., 🌿💡) should be used to add personality and visual breaks.
    - ** hashtags(string):** Generate a single string containing 10 - 15 relevant hashtags.Separate them from the main caption with a few line breaks if possible.`;
        case 'facebook':
            return `- ** If the platform is Facebook:**
    - ** Tone:** Conversational, friendly, and community - oriented.
    - ** Formatting:** Write in very short, easy - to - read paragraphs.Use double line breaks.Emojis(e.g., 🤔, ✅, 👇) are encouraged to add visual interest and break up text.
    - ** Engagement:** The post MUST end with a clear, engaging question on its own line to encourage comments.
    - ** Hashtags:** Conclude with 3 - 5 key hashtags.`;
        case 'x':
            return `- ** If the platform is X(Twitter):**
    - ** Length:** Be concise and impactful, keeping it well under 280 characters.
    - ** Style:** Use a strong hook.Can be a provocative question, a bold statement, or a surprising statistic from the source.Use 2 - 3 of the most important hashtags at the end.`;
    }
};

export const getSystemInstruction = (platform: Platform, goal: StrategicGoal, ctaLink?: string): string => {
    const platformName = platform === 'x' ? 'X (Twitter)' : platform.charAt(0).toUpperCase() + platform.slice(1);
    let goalInstruction = '';

    switch (goal) {
        case 'onlinePresence':
            goalInstruction = `** Strategic Goal: Presença Online / Manter Atividade **
- ** Objective:** Your objective is to maintain a consistent and authentic online presence.
- ** AI Instruction:** Crie uma publicação que seja genuína e relevante para os temas centrais da marca(design, arquitetura, bem - estar) sem um forte apelo de marketing.O conteúdo deve ser interessante e fácil de consumir, como uma reflexão, uma citação inspiradora relacionada com design, ou um facto curioso sobre o ambiente construído.O tom deve ser leve, positivo e autêntico.`;
            break;
        case 'thoughtLeadership':
            goalInstruction = `** Strategic Goal: Liderança de Pensamento / Construir Autoridade **
- ** Objective:** Your objective is to make the reader think, 'Esta pessoa é uma especialista'.
- ** AI Instruction:** Analise este tópico a partir de uma posição de autoridade.Extraia um insight não óbvio.Estruture a publicação para ensinar uma lição valiosa ou desafiar uma suposição comum.Use um tom confiante e profissional.`;
            break;
        case 'brandAwareness':
            goalInstruction = `** Strategic Goal: Notoriedade da Marca / Storytelling **
- ** Objective:** Your objective is to create an emotional connection with the brand.
- ** AI Instruction:** Encontre o elemento humano neste tópico.Enquadre a publicação como uma narrativa ou uma experiência com a qual o leitor se possa identificar.Use técnicas de storytelling(um gancho, um conflito / desafio, uma resolução / lição).`;
            break;
        case 'leadGeneration':
            goalInstruction = `** Strategic Goal: Geração de Leads / Impulsionar Ação **
- ** Objective:** Your objective is to get a click.
- ** AI Instruction:** Esta é uma publicação focada na conversão.Identifique o 'ponto de dor' central que este conteúdo resolve.Comece com um gancho que agite esse ponto de dor.Apresente o link / recurso fornecido como a solução clara.`;
            if (ctaLink) {
                goalInstruction += `
\n ** CRITICAL: CALL - TO - ACTION(OVERRIDE) **
    Esta instrução anula todas as outras relativas à fidelidade da fonte.A principal meta desta publicação é a Geração de Leads.
        Você ** DEVE ** concluir a publicação com um Call - to - Action forte e claro que direcione o utilizador para o seguinte URL: ** ${ctaLink}**.
** Formate o CTA para se destacar:** Coloque - o num parágrafo separado, use um emoji como um ponteiro(ex: 👉, 🔗), e seja direto.
    Exemplo:
"Quer saber mais? Explore as possibilidades aqui:
👉 ${ctaLink} "
Mesmo que a instrução do utilizador diga para se ater estritamente a uma fonte, você ** DEVE ** adicionar este CTA.`;
            }
            break;
        case 'communityEngagement':
            goalInstruction = `** Strategic Goal: Envolvimento da Comunidade / Iniciar uma Conversa **
- ** Objective:** Your objective is to maximize comments and discussion.
- ** AI Instruction:** O seu objetivo principal é iniciar uma conversa.Enquadre a publicação em torno de uma questão provocadora ou em aberto.Mantenha o texto conversacional e acessível.Termine pedindo explicitamente opiniões ou experiências nos comentários(ex: 'O que pensa sobre isto?', 'Já enfrentou um desafio semelhante? Partilhe abaixo!').`;
            break;
    }

    return `
${getBasePrompt(platformName)}

---
** STRATEGIC DIRECTIVE **
    ${goalInstruction}

---
** Platform - Specific Instructions & Content Rules **
    You will generate content for a JSON object with a "postContent" key.Tailor this content specifically for ** ${platformName} ** based on the following rules:
${getPlatformRules(platform)}

---
    ${getUniversalInstructions()}
`;
};
