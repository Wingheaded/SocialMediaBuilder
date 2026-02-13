import type { Member } from '../types';

export type WorkspaceRole = Member['role'] | null | undefined;
export type PlatformRole = 'super_admin' | 'standard';

export function isAdminRole(role: WorkspaceRole): boolean {
    return role === 'admin';
}

export function canWritePosts(role: WorkspaceRole): boolean {
    return role === 'admin' || role === 'editor';
}

export function isReadOnlyRole(role: WorkspaceRole): boolean {
    return !canWritePosts(role);
}

export function canManageWorkspace(role: WorkspaceRole): boolean {
    return isAdminRole(role);
}

function normalizeEmail(email: string): string {
    return email.trim().toLowerCase();
}

function parseSuperAdminEmails(): Set<string> {
    const rawValue = import.meta.env.VITE_SUPER_ADMIN_EMAILS || '';
    const emails = rawValue
        .split(',')
        .map(normalizeEmail)
        .filter(Boolean);

    return new Set(emails);
}

const SUPER_ADMIN_EMAILS = parseSuperAdminEmails();

export function getPlatformRole(email: string | null | undefined, isSuperAdminClaim = false): PlatformRole {
    if (isSuperAdminClaim) return 'super_admin';
    if (!email) return 'standard';
    return SUPER_ADMIN_EMAILS.has(normalizeEmail(email)) ? 'super_admin' : 'standard';
}

export function canProvisionWorkspaces(platformRole: PlatformRole): boolean {
    return platformRole === 'super_admin';
}
