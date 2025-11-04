
export enum InputType {
  TEXT = 'Texto',
  VOICE = 'Voz',
  URL = 'URL',
  FILE = 'Ficheiro',
}

export type ImageType = 'fetched' | 'generated';

export interface PostContent {
  text: string;
  imageUrl: string | null;
  imageType?: ImageType;
  source?: InspirationSource; // Optional: track the source used for generation
}

export type ViewMode = 'single' | 'planner';

export type InspirationCategory = 
  | 'BIOPHILIA' 
  | 'ACOUSTICS' 
  | 'LIGHTING' 
  | 'WELLNESS' 
  | 'INSTITUTIONAL'
  | 'PARTNER';

export interface InspirationSource {
  title: string;
  url: string;
  publication: string;
  category: InspirationCategory;
}
