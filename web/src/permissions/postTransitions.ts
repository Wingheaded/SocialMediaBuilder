import type { Member, PostStatus } from '../types';

type WorkspaceRole = Member['role'];

const APPROVER_STATUSES: PostStatus[] = ['approved', 'rejected'];

const BASE_TRANSITIONS: Record<PostStatus, PostStatus[]> = {
    draft: ['ready', 'pending_approval', 'scheduled', 'posted', 'error'],
    ready: ['draft', 'pending_approval', 'scheduled', 'posted', 'error'],
    pending_approval: ['approved', 'rejected', 'ready', 'draft'],
    approved: ['scheduled', 'posted', 'ready', 'error'],
    rejected: ['draft', 'ready', 'pending_approval'],
    scheduled: ['posted', 'error', 'draft', 'ready'],
    posted: ['error'],
    error: ['draft', 'ready', 'pending_approval', 'scheduled'],
};

export function canWritePostStatus(role: WorkspaceRole | null | undefined): boolean {
    return role === 'admin' || role === 'editor';
}

export function getAvailableStatusTransitions(
    role: WorkspaceRole | null | undefined,
    currentStatus: PostStatus,
): PostStatus[] {
    if (!canWritePostStatus(role)) return [currentStatus];

    const transitions = BASE_TRANSITIONS[currentStatus] || [];
    return [currentStatus, ...transitions];
}

export function validateStatusTransition(
    role: WorkspaceRole | null | undefined,
    fromStatus: PostStatus,
    toStatus: PostStatus,
    changeNotes?: string,
): string | null {
    if (fromStatus === toStatus) return null;

    if (!canWritePostStatus(role)) {
        return 'You do not have permission to change post status.';
    }

    const allowedTargets = BASE_TRANSITIONS[fromStatus] || [];
    if (!allowedTargets.includes(toStatus)) {
        return `Invalid status transition: ${fromStatus} -> ${toStatus}.`;
    }

    if (APPROVER_STATUSES.includes(toStatus) && fromStatus !== 'pending_approval') {
        return `${toStatus} is only allowed from pending_approval.`;
    }

    if (toStatus === 'rejected' && !changeNotes?.trim()) {
        return 'Rejection requires change notes.';
    }

    return null;
}
