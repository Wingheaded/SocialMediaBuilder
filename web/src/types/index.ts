// Type Definitions — aligned with PRD v1.0 + v1.1

// ── Auth ──
export interface User {
    uid: string;
    email: string | null;
    displayName: string | null;
    photoURL: string | null;
    isSuperAdmin?: boolean;
}

// ── Multi-Tenant ──
export type PostingDay = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';

export interface Client {
    id: string;
    name: string;
    logo?: string;
    slug?: string;
    timezone?: string;
    status: 'active' | 'inactive';
    memberIds: string[];
    enabledPlatforms?: Platform[];
    notificationPreferences?: WorkspaceNotificationPreferences;

    // Cadence: which days of the week this workspace posts (defaults Mon-Fri)
    postingDays?: PostingDay[];

    // AI Integration Settings
    aiBrandConfig?: any; // To be explicitly typed later or left dynamic
    aiInspirationSources?: any[]; // To be explicitly typed later or left dynamic

    createdAt: Date;
    createdBy?: string;
    ownerUid?: string;
    updatedAt?: Date;
}

export type NotificationPreferenceKey =
    | 'postChangeNotesCreate'
    | 'postChangeNotesUpdate'
    | 'postPendingApproval'
    | 'postApproved'
    | 'postRejected'
    | 'postPosted'
    | 'postError';

export type WorkspaceNotificationPreferences = Partial<Record<NotificationPreferenceKey, boolean>> & {
    criticalOnly?: boolean;
};
export type NotificationDeliveryMode = 'all' | 'critical_only';

export interface CreateWorkspaceInput {
    name: string;
    slug?: string;
    logo?: string;
    timezone?: string;
    ownerEmail?: string;
}

export interface CreateWorkspaceResult {
    workspaceId: string;
    slug?: string;
}

export interface DeleteWorkspaceInput {
    workspaceId: string;
}

export interface DeleteWorkspaceResult {
    deleted: boolean;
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
    expiresAt?: Date;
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
export type PostStatus =
    | 'draft'
    | 'ready'
    | 'pending_approval'
    | 'approved'
    | 'rejected'
    | 'scheduled'
    | 'posted'
    | 'error';

export type Platform = 'linkedin' | 'instagram' | 'facebook' | 'tiktok' | 'youtube' | 'x';

export type PostFormat = 'image' | 'video' | 'carousel' | 'reel' | 'story' | 'text';

export type StrategicGoal =
    | 'thoughtLeadership'
    | 'brandAwareness'
    | 'leadGeneration'
    | 'communityEngagement'
    | 'onlinePresence';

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
    strategicGoal?: StrategicGoal;

    // AI Generation Metadata
    aiMeta?: {
        model?: string;
        promptVersion?: string;
        sourceRefs?: string[];
        inputType?: string;
        generationTimestamp?: Date;
    };

    // Notification Metadata (Anti-spam)
    lastNotifiedAt?: {
        changeNotes?: number; // Timestamp ms
    };

    // Metadata
    createdAt: Date;
    createdBy: string;
    updatedAt?: Date;
    updatedBy?: string;
}

export interface PostComment {
    id: string;
    message: string;
    createdBy: string;
    createdByEmail?: string;
    createdByName?: string;
    createdAt?: Date;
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
    pending_approval: { label: 'Pending Approval', color: 'var(--color-warning)', bgColor: 'var(--color-warning-bg)' },
    approved: { label: 'Approved', color: 'var(--color-success)', bgColor: 'var(--color-success-bg)' },
    rejected: { label: 'Rejected', color: 'var(--color-error)', bgColor: 'var(--color-error-bg)' },
    scheduled: { label: 'Scheduled', color: 'var(--color-scheduled)', bgColor: 'var(--color-scheduled-bg)' },
    posted: { label: 'Posted', color: 'var(--color-success)', bgColor: 'var(--color-success-bg)' },
    error: { label: 'Error', color: 'var(--color-error)', bgColor: 'var(--color-error-bg)' },
};
