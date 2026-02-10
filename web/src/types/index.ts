// Type Definitions
export interface Client {
    id: string;
    name: string;
    status: 'active' | 'inactive';
    memberIds: string[];
    createdAt: Date;
    updatedAt?: Date;
}

export interface Member {
    id: string;
    userId: string;
    role: 'admin' | 'editor' | 'viewer';
    joinedAt: Date;
}

export interface Brand {
    id: string;
    name: string;
    color: string;
    status: 'active' | 'inactive';
    createdAt: Date;
}

export type PostStatus = 'draft' | 'ready' | 'scheduled' | 'posted' | 'error';
export type Platform = 'linkedin' | 'instagram' | 'twitter';

export interface Post {
    id: string;
    content: string;
    status: PostStatus;
    platform: Platform;
    brandId: string;
    scheduledTime: Date | null;
    createdAt: Date;
    createdBy: string;
    updatedAt?: Date;
}

export interface Settings {
    id: string;
    timezone: string;
    dateFormat: string;
    features?: {
        linkedin?: boolean;
        instagram?: boolean;
        twitter?: boolean;
    };
}

export interface User {
    uid: string;
    email: string | null;
    displayName: string | null;
    photoURL: string | null;
}
