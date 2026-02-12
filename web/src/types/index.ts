// Type Definitions — aligned with PRD v1.0 + v1.1

// ── Auth ──
export interface User {
    uid: string;
    email: string | null;
    displayName: string | null;
    photoURL: string | null;
}

// ── Multi-Tenant ──
export interface Client {
    id: string;
    name: string;
    logo?: string;
    slug?: string;
    timezone?: string;
    status: 'active' | 'inactive';
    memberIds: string[];
    enabledPlatforms?: Platform[];
    createdAt: Date;
    updatedAt?: Date;
}

export interface Member {
    id: string;
    userId: string;
    email?: string;
    displayName?: string;
    role: 'admin' | 'editor' | 'viewer';
    joinedAt: Date;
}

export type InviteRole = 'editor' | 'viewer';

export interface ClientInvite {
    id: string;
    email: string;
    clientId: string;
    role: InviteRole;
    invitedBy: string;
    createdAt?: Date;
}

// ── Brands ──
export interface Brand {
    id: string;
    name: string;
    color: string;
    status: 'active' | 'inactive';
    createdAt: Date;
}

// ── Posts (PRD §4.2) ──
export type PostStatus = 'draft' | 'ready' | 'scheduled' | 'posted' | 'error';

export type Platform = 'linkedin' | 'instagram' | 'facebook' | 'tiktok' | 'youtube';

export type PostFormat = 'image' | 'video' | 'carousel' | 'reel' | 'story' | 'text';

export const MONTHS = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
] as const;

export type Month = typeof MONTHS[number];

export interface PostMedia {
    type: 'drive' | 'storage' | 'url';
    url: string;
    name?: string;
}

export interface Post {
    id: string;
    postId: string;           // Human-readable (e.g. P001)
    month: string;            // "Janeiro", "Fevereiro", etc.
    platform: Platform;
    format: PostFormat;
    brandId: string;
    title: string;
    copy: string;             // Full post copy
    status: PostStatus;

    // Optional / Conditional
    media?: PostMedia;
    changeNotes?: string;
    scheduledFor?: Date | null;
    postedAt?: Date | null;
    publishedUrl?: string;    // Platform-agnostic (replaces linkedinUrl)
    error?: string;

    // Metadata
    createdAt: Date;
    createdBy: string;
    updatedAt?: Date;
    updatedBy?: string;
}

// ── Filters ──
export interface PostFilters {
    month?: string;
    brandId?: string;
    status?: PostStatus;
    format?: PostFormat;
    platform?: Platform;
    search?: string;
    overdue?: boolean; // New filter for overdue posts
}

// ── Settings ──
export interface Settings {
    id: string;
    timezone: string;
    dateFormat: string;
    enabledPlatforms?: Platform[];
}

// ── Status display helpers ──
export const STATUS_CONFIG: Record<PostStatus, { label: string; color: string; bgColor: string }> = {
    draft: { label: 'Draft', color: 'var(--color-draft)', bgColor: 'var(--color-draft-bg)' },
    ready: { label: 'Ready', color: 'var(--color-ready)', bgColor: 'var(--color-ready-bg)' },
    scheduled: { label: 'Scheduled', color: 'var(--color-scheduled)', bgColor: 'var(--color-scheduled-bg)' },
    posted: { label: 'Posted', color: 'var(--color-success)', bgColor: 'var(--color-success-bg)' },
    error: { label: 'Error', color: 'var(--color-error)', bgColor: 'var(--color-error-bg)' },
};
