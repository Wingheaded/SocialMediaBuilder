import { getFunctions, httpsCallable } from 'firebase/functions';
import { app } from '../lib/firebase'; // Assuming firebase is initialized here
import type { InspirationSource } from '../components/ai-generator/types';

// Initialize functions with right region if needed. E.g., getFunctions(app, 'europe-west1')
const functions = getFunctions(app);

// Callable functions references
const generateAIContentCallable = httpsCallable<any, any>(functions, 'generateAIContent');
const generateAIImageCallable = httpsCallable<any, any>(functions, 'generateAIImage');
const generateInspirationSourcesCallable = httpsCallable<any, any>(functions, 'generateInspirationSources');

export interface GenerateContentParams {
    workspaceId: string;
    platform: 'linkedin' | 'instagram' | 'facebook' | 'tiktok' | 'youtube' | 'x';
    strategicGoal?: string;
    inputType?: 'Texto' | 'Voz' | 'URL' | 'Ficheiro';
    content: string;
    ctaLink?: string;
    enableWebSearch?: boolean;
    previousPostText?: string;
}

export interface GenerateContentResponse {
    postContent: string | { caption: string; hashtags: string };
    suggestedImagePrompt?: string;
    trace: {
        model: string;
        latencyMs: number;
        requestId: string;
    };
}

export interface GenerateImageParams {
    workspaceId: string;
    prompt: string;
}

export interface GenerateImageResponse {
    /** Firebase Storage public URL for the generated image. The backend handles upload. */
    imageUrl: string;
    mimeType: string;
    trace: {
        model: string;
        latencyMs: number;
        requestId: string;
    };
}

export interface GenerateInspirationSourcesResponse {
    sources: InspirationSource[];
    trace: {
        model: string;
        latencyMs: number;
        requestId: string;
        webSearchUsed: boolean;
    };
}

export const geminiService = {
    /**
     * Generates social media post content using the secure Cloud Function proxy.
     */
    async generateContent(params: GenerateContentParams): Promise<GenerateContentResponse> {
        try {
            const response = await generateAIContentCallable(params);
            return response.data as GenerateContentResponse;
        } catch (error: any) {
            console.error('Error generating AI content:', error);
            const details = typeof error?.details === 'string' ? error.details : null;
            const message = details || error?.message || 'Failed to generate content';
            throw new Error(message);
        }
    },

    /**
     * Generates a single image using the secure Cloud Function proxy.
     * Returns a Firebase Storage URL; the backend handles upload.
     */
    async generateImage(params: GenerateImageParams): Promise<GenerateImageResponse> {
        try {
            const response = await generateAIImageCallable(params);
            return response.data as GenerateImageResponse;
        } catch (error: any) {
            console.error('Error generating AI image:', error);
            const details = typeof error?.details === 'string' ? error.details : null;
            const message = details || error?.message || 'Failed to generate image';
            throw new Error(message);
        }
    },

    /**
     * Fetches dynamic layout/inspiration sources using Gemini API and Google Search.
     */
    async generateInspirationSources(workspaceId: string): Promise<GenerateInspirationSourcesResponse> {
        try {
            const response = await generateInspirationSourcesCallable({ workspaceId });
            return response.data as GenerateInspirationSourcesResponse;
        } catch (error: any) {
            console.error('Error fetching dynamic inspiration sources:', error);
            const details = typeof error?.details === 'string' ? error.details : null;
            const message = details || error?.message || 'Falha ao pesquisar por novas sugestões.';
            throw new Error(message);
        }
    }
};
