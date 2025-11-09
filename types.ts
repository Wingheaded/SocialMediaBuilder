
export enum InputType {
  TEXT = 'Texto',
  VOICE = 'Voz',
  URL = 'URL',
  FILE = 'Ficheiro',
}

export type ImageType = 'fetched' | 'generated' | 'uploaded';

export type Platform = 'linkedin' | 'instagram' | 'facebook' | 'x';

export type StrategicGoal = 'thoughtLeadership' | 'brandAwareness' | 'leadGeneration' | 'communityEngagement' | 'onlinePresence';

export interface InstagramContent {
  caption: string;
  hashtags: string;
}

export type PlatformContent = string | InstagramContent;

export interface PostContent {
  platform: Platform; // The platform this content was generated for
  imageUrl: string | null;
  imageType?: ImageType;
  source?: InspirationSource; // Optional: track the source used for generation
  // Note: This will only ever contain one key, matching the `platform` property above.
  // The structure is kept for partial backward compatibility with planner components.
  platforms: Partial<Record<Platform, PlatformContent>>;
}

export type ViewMode = 'single' | 'planner';

export type InspirationCategory = string;

export interface InspirationSource {
  title: string;
  url: string;
  publication: string;
  category: InspirationCategory;
}
