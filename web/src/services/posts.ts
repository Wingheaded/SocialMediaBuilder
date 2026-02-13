// Posts Firestore Service — CRUD operations scoped to a client
import {
    collection,
    doc,
    getDoc,
    getDocs,
    addDoc,
    updateDoc,
    deleteDoc,
    writeBatch,
    query,
    where,
    orderBy,
    serverTimestamp,
    type QueryConstraint,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import type {
    Member,
    NotificationPreferenceKey,
    Post,
    PostFilters,
    WorkspaceNotificationPreferences,
} from '../types';
import { formatPostIdFromIndex, sortPostsChronologically } from '../utils/postOrdering';
import { validateStatusTransition } from '../permissions/postTransitions';

function postsRef(clientId: string) {
    return collection(db, 'clients', clientId, 'posts');
}

// Firestore rejects undefined values — strip them before writing
function stripUndefined(obj: Record<string, unknown>): Record<string, unknown> {
    return Object.fromEntries(
        Object.entries(obj).filter(([, v]) => v !== undefined)
    );
}

function postDoc(clientId: string, postId: string) {
    return doc(db, 'clients', clientId, 'posts', postId);
}

function clientDoc(clientId: string) {
    return doc(db, 'clients', clientId);
}

function memberDoc(clientId: string, userId: string) {
    return doc(db, 'clients', clientId, 'members', userId);
}

function auditLogsRef(clientId: string) {
    return collection(db, 'clients', clientId, 'auditLogs');
}

type MemberNotification = {
    id: string;
    email: string;
    role: Member['role'];
    displayName?: string;
};

const DEFAULT_NOTIFICATION_PREFERENCES: Record<NotificationPreferenceKey, boolean> = {
    postChangeNotesCreate: true,
    postChangeNotesUpdate: true,
    postPendingApproval: true,
    postApproved: true,
    postRejected: true,
    postPosted: true,
    postError: true,
};

async function getWorkspaceMeta(clientId: string): Promise<{
    name: string;
    notificationPreferences: WorkspaceNotificationPreferences;
}> {
    const snap = await getDoc(clientDoc(clientId));
    if (!snap.exists()) {
        return {
            name: 'Workspace',
            notificationPreferences: {},
        };
    }

    const data = snap.data();
    const name = typeof data.name === 'string' && data.name.trim().length > 0 ? data.name : 'Workspace';

    return {
        name,
        notificationPreferences: (data.notificationPreferences || {}) as WorkspaceNotificationPreferences,
    };
}

function isNotificationEnabled(
    preferences: WorkspaceNotificationPreferences,
    key: NotificationPreferenceKey,
): boolean {
    // Critical Only Mode: Only allow rejected, error, and posted events
    if (preferences.criticalOnly) {
        const CRITICAL_KEYS: NotificationPreferenceKey[] = ['postRejected', 'postError', 'postPosted'];
        if (!CRITICAL_KEYS.includes(key)) return false;
    }

    const value = preferences[key];
    if (typeof value === 'boolean') return value;
    return DEFAULT_NOTIFICATION_PREFERENCES[key];
}

async function getWorkspaceMembers(clientId: string): Promise<MemberNotification[]> {
    const snap = await getDocs(collection(db, 'clients', clientId, 'members'));

    const members: MemberNotification[] = [];
    snap.docs.forEach((memberDoc) => {
        const data = memberDoc.data();
        const email = typeof data.email === 'string' ? data.email.trim().toLowerCase() : '';
        const role = data.role as Member['role'];

        if (!email || !role) return;

        members.push({
            id: memberDoc.id,
            email,
            role,
            displayName: typeof data.displayName === 'string' ? data.displayName : undefined,
        });
    });

    return members;
}

async function getMemberRole(clientId: string, userId: string): Promise<Member['role'] | null> {
    const snap = await getDoc(memberDoc(clientId, userId));
    if (!snap.exists()) return null;

    const role = snap.data().role as Member['role'] | undefined;
    if (role === 'admin' || role === 'editor' || role === 'viewer') {
        return role;
    }
    return null;
}

function uniqueEmails(emails: string[]): string[] {
    return Array.from(new Set(emails.map((email) => email.trim().toLowerCase()).filter(Boolean)));
}

function getRoleRecipientEmails(
    members: MemberNotification[],
    roles: Member['role'][],
    excludedUserId?: string
): string[] {
    return uniqueEmails(
        members
            .filter((member) => roles.includes(member.role) && member.id !== excludedUserId)
            .map((member) => member.email)
    );
}

function addFallbackActorRecipientIfNeeded(
    recipients: string[],
    members: MemberNotification[],
    actorUserId?: string
): string[] {
    if (recipients.length > 0 || !actorUserId) return recipients;

    const actor = members.find((member) => member.id === actorUserId);
    if (!actor) return recipients;

    if (actor.role !== 'admin' && actor.role !== 'editor') return recipients;
    return uniqueEmails([...recipients, actor.email]);
}

async function queueEmail(to: string[], subject: string, html: string): Promise<void> {
    const recipients = uniqueEmails(to);
    if (recipients.length === 0) return;

    await addDoc(collection(db, 'mail'), {
        to: recipients,
        message: {
            subject,
            html,
        },
    });
}

const CHANGE_NOTES_COOLDOWN_MS = 15 * 60 * 1000; // 15 minutes

async function notifyChangeNotesOnCreate(clientId: string, post: Omit<Post, 'id' | 'createdAt' | 'updatedAt'>): Promise<void> {
    const changeNotes = post.changeNotes?.trim();
    if (!changeNotes) return;

    const [workspaceMeta, members] = await Promise.all([
        getWorkspaceMeta(clientId),
        getWorkspaceMembers(clientId),
    ]);

    if (!isNotificationEnabled(workspaceMeta.notificationPreferences, 'postChangeNotesCreate')) {
        return;
    }

    const workspaceName = workspaceMeta.name;

    let recipients = getRoleRecipientEmails(members, ['admin', 'editor'], post.createdBy);
    recipients = addFallbackActorRecipientIfNeeded(recipients, members, post.createdBy);
    const author = members.find((member) => member.id === post.createdBy);
    const authorLabel = author?.displayName || author?.email || 'A team member';
    const postLabel = post.postId || post.title || 'New Post';

    await queueEmail(
        recipients,
        `[${workspaceName}] New post requires review: ${postLabel}`,
        `
            <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
                <h2>New post with change notes</h2>
                <p><strong>Workspace:</strong> ${workspaceName}</p>
                <p><strong>Post:</strong> ${post.title || post.postId || 'Untitled post'}</p>
                <p><strong>Author:</strong> ${authorLabel}</p>
                <p><strong>Change notes:</strong></p>
                <p style="white-space: pre-wrap; background: #f7f7f7; padding: 12px; border-radius: 8px;">${changeNotes}</p>
                <p style="margin-top: 24px;">
                    <a href="${window.location.origin}/posts" style="background: #111827; color: #ffffff; padding: 10px 16px; border-radius: 6px; text-decoration: none;">Open Posts</a>
                </p>
            </div>
        `
    );
}

async function notifyChangeNotesOnUpdate(
    clientId: string,
    post: Post,
    actorUserId: string | undefined,
    changeNotes: string,
): Promise<void> {
    // 1. Check debounce/cooldown
    if (post.lastNotifiedAt?.changeNotes) {
        const timeSinceLast = Date.now() - post.lastNotifiedAt.changeNotes;
        if (timeSinceLast < CHANGE_NOTES_COOLDOWN_MS) {
            console.log(`Skipping change notes notification: cooldown active (${Math.round(timeSinceLast / 1000)}s / ${CHANGE_NOTES_COOLDOWN_MS / 1000}s)`);
            return;
        }
    }

    const [workspaceMeta, members] = await Promise.all([
        getWorkspaceMeta(clientId),
        getWorkspaceMembers(clientId),
    ]);

    if (!isNotificationEnabled(workspaceMeta.notificationPreferences, 'postChangeNotesUpdate')) {
        return;
    }

    const workspaceName = workspaceMeta.name;

    let recipients = getRoleRecipientEmails(members, ['admin', 'editor'], actorUserId);
    recipients = addFallbackActorRecipientIfNeeded(recipients, members, actorUserId);
    const actor = members.find((member) => member.id === actorUserId);
    const actorLabel = actor?.displayName || actor?.email || 'A team member';
    const postLabel = post.postId || post.title || 'Post';

    await queueEmail(
        recipients,
        `[${workspaceName}] Change notes updated: ${postLabel}`,
        `
            <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
                <h2>Post change notes updated</h2>
                <p><strong>Workspace:</strong> ${workspaceName}</p>
                <p><strong>Post:</strong> ${post.title || post.postId || 'Untitled post'}</p>
                <p><strong>Updated by:</strong> ${actorLabel}</p>
                <p><strong>Change notes:</strong></p>
                <p style="white-space: pre-wrap; background: #f7f7f7; padding: 12px; border-radius: 8px;">${changeNotes}</p>
                <p style="margin-top: 24px;">
                    <a href="${window.location.origin}/posts" style="background: #111827; color: #ffffff; padding: 10px 16px; border-radius: 6px; text-decoration: none;">Open Posts</a>
                </p>
            </div>
        `
    );

    // Update lastNotifiedAt (Change Notes)
    try {
        await updateDoc(postDoc(clientId, post.id), {
            'lastNotifiedAt.changeNotes': Date.now()
        });
    } catch (e) {
        console.warn('Failed to update lastNotifiedAt timestamp', e);
    }
}

async function notifyStatusChange(
    clientId: string,
    before: Post,
    afterStatus: string,
    actorUserId?: string,
    contextNote?: string,
    publishedUrl?: string,
): Promise<void> {
    if (before.status === afterStatus) return;

    const relevantStatuses = new Set(['pending_approval', 'approved', 'rejected', 'posted', 'error']);
    if (!relevantStatuses.has(afterStatus)) return;

    const [workspaceMeta, members] = await Promise.all([
        getWorkspaceMeta(clientId),
        getWorkspaceMembers(clientId),
    ]);

    const statusPreferenceKey: Record<string, NotificationPreferenceKey> = {
        pending_approval: 'postPendingApproval',
        approved: 'postApproved',
        rejected: 'postRejected',
        posted: 'postPosted',
        error: 'postError',
    };

    const preferenceKey = statusPreferenceKey[afterStatus];
    if (preferenceKey && !isNotificationEnabled(workspaceMeta.notificationPreferences, preferenceKey)) {
        return;
    }

    const workspaceName = workspaceMeta.name;

    const roleRecipients = getRoleRecipientEmails(members, ['admin', 'editor'], actorUserId);
    const creator = members.find((member) => member.id === before.createdBy);
    let recipients = uniqueEmails([
        ...roleRecipients,
        creator?.email || '',
    ]);
    recipients = addFallbackActorRecipientIfNeeded(recipients, members, actorUserId);

    const actor = members.find((member) => member.id === actorUserId);
    const actorLabel = actor?.displayName || actor?.email || 'A team member';
    const postLabel = before.postId || before.title || 'Post';

    const statusTitleMap: Record<string, string> = {
        pending_approval: 'Post submitted for approval',
        approved: 'Post approved',
        rejected: 'Post rejected',
        posted: 'Post published',
        error: 'Post requires attention (error status)',
    };

    await queueEmail(
        recipients,
        `[${workspaceName}] ${statusTitleMap[afterStatus]}: ${postLabel}`,
        `
            <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
                <h2>${statusTitleMap[afterStatus]}</h2>
                <p><strong>Workspace:</strong> ${workspaceName}</p>
                <p><strong>Post:</strong> ${before.title || before.postId || 'Untitled post'}</p>
                <p><strong>Changed by:</strong> ${actorLabel}</p>
                <p><strong>From:</strong> ${before.status}</p>
                <p><strong>To:</strong> ${afterStatus}</p>
                ${afterStatus === 'posted' && publishedUrl ? `<p><strong>Published URL:</strong> <a href="${publishedUrl}">${publishedUrl}</a></p>` : ''}
                ${contextNote ? `<p><strong>Notes:</strong> ${contextNote}</p>` : ''}
                <p style="margin-top: 24px;">
                    <a href="${window.location.origin}/posts" style="background: #111827; color: #ffffff; padding: 10px 16px; border-radius: 6px; text-decoration: none;">Open Posts</a>
                </p>
            </div>
        `
    );
}

async function renumberPosts(clientId: string): Promise<void> {
    const snap = await getDocs(postsRef(clientId));

    const posts = snap.docs.map(d => ({
        id: d.id,
        ...d.data(),
        createdAt: d.data().createdAt?.toDate?.() || new Date(0),
        updatedAt: d.data().updatedAt?.toDate?.() || undefined,
        scheduledFor: d.data().scheduledFor?.toDate?.() || null,
        postedAt: d.data().postedAt?.toDate?.() || null,
    })) as Post[];

    const orderedPosts = sortPostsChronologically(posts);
    const updates = orderedPosts
        .map((post, index) => ({
            id: post.id,
            nextPostId: formatPostIdFromIndex(index + 1),
            currentPostId: post.postId,
        }))
        .filter(item => item.currentPostId !== item.nextPostId);

    if (updates.length === 0) return;

    const chunkSize = 500;
    for (let i = 0; i < updates.length; i += chunkSize) {
        const chunk = updates.slice(i, i + chunkSize);
        const batch = writeBatch(db);

        chunk.forEach(item => {
            batch.update(postDoc(clientId, item.id), {
                postId: item.nextPostId,
                updatedAt: serverTimestamp(),
            });
        });

        await batch.commit();
    }
}

export async function syncPostIdsToChronologicalOrder(clientId: string): Promise<void> {
    await renumberPosts(clientId);
}

export async function getPosts(clientId: string, filters?: PostFilters): Promise<Post[]> {
    const constraints: QueryConstraint[] = [];

    if (filters?.month) constraints.push(where('month', '==', filters.month));
    if (filters?.brandId) constraints.push(where('brandId', '==', filters.brandId));
    if (filters?.status) constraints.push(where('status', '==', filters.status));
    if (filters?.format) constraints.push(where('format', '==', filters.format));
    if (filters?.platform) constraints.push(where('platform', '==', filters.platform));

    constraints.push(orderBy('createdAt', 'desc'));

    const q = query(postsRef(clientId), ...constraints);
    const snap = await getDocs(q);

    let posts = snap.docs.map(d => ({
        id: d.id,
        ...d.data(),
        createdAt: d.data().createdAt?.toDate?.() || new Date(),
        updatedAt: d.data().updatedAt?.toDate?.() || undefined,
        scheduledFor: d.data().scheduledFor?.toDate?.() || null,
        postedAt: d.data().postedAt?.toDate?.() || null,
    })) as Post[];

    // Client-side search filter (Firestore doesn't support full-text search)
    if (filters?.search) {
        const term = filters.search.toLowerCase();
        posts = posts.filter(p =>
            p.title.toLowerCase().includes(term) ||
            p.copy.toLowerCase().includes(term) ||
            p.postId.toLowerCase().includes(term)
        );
    }

    return posts;
}

export async function getPost(clientId: string, postId: string): Promise<Post | null> {
    const snap = await getDoc(postDoc(clientId, postId));
    if (!snap.exists()) return null;

    const data = snap.data();
    return {
        id: snap.id,
        ...data,
        createdAt: data.createdAt?.toDate?.() || new Date(),
        updatedAt: data.updatedAt?.toDate?.() || undefined,
        scheduledFor: data.scheduledFor?.toDate?.() || null,
        postedAt: data.postedAt?.toDate?.() || null,
    } as Post;
}

export async function createPost(clientId: string, post: Omit<Post, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
    const docRef = await addDoc(postsRef(clientId), stripUndefined({
        ...post,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
    }));

    await renumberPosts(clientId);

    notifyChangeNotesOnCreate(clientId, post).catch((error) => {
        console.warn('Failed to queue create/change-notes notification email:', error);
    });

    return docRef.id;
}

export async function updatePost(clientId: string, postId: string, updates: Partial<Post>): Promise<void> {
    const before = await getPost(clientId, postId);
    const { id, ...data } = updates;

    if (before && typeof data.status === 'string') {
        const actorUserId = typeof data.updatedBy === 'string' ? data.updatedBy : '';
        const actorRole = actorUserId ? await getMemberRole(clientId, actorUserId) : null;

        const transitionError = validateStatusTransition(
            actorRole,
            before.status,
            data.status,
            typeof data.changeNotes === 'string' ? data.changeNotes : before.changeNotes
        );

        if (transitionError) {
            throw new Error(transitionError);
        }
    }

    await updateDoc(postDoc(clientId, postId), stripUndefined({
        ...data,
        updatedAt: serverTimestamp(),
    }));

    const shouldRenumber = Object.prototype.hasOwnProperty.call(data, 'scheduledFor')
        || Object.prototype.hasOwnProperty.call(data, 'status');

    if (shouldRenumber) {
        await renumberPosts(clientId);
    }

    if (before && typeof data.status === 'string') {
        const note = typeof data.changeNotes === 'string' ? data.changeNotes.trim() : undefined;
        const publishedUrl = typeof data.publishedUrl === 'string' ? data.publishedUrl.trim() : (before.publishedUrl || undefined);
        notifyStatusChange(clientId, before, data.status, data.updatedBy, note, publishedUrl).catch((error) => {
            console.warn('Failed to queue status-change notification email:', error);
        });

        if (before.status !== data.status) {
            addDoc(auditLogsRef(clientId), {
                type: 'post_status_transition',
                postId,
                postLabel: before.postId || before.title || postId,
                fromStatus: before.status,
                toStatus: data.status,
                changedBy: data.updatedBy || 'unknown',
                reason: note || null,
                createdAt: serverTimestamp(),
            }).catch((error) => {
                console.warn('Failed to write post status transition audit log:', error);
            });
        }
    }

    if (before && typeof data.changeNotes === 'string') {
        const previousNotes = before.changeNotes?.trim() || '';
        const nextNotes = data.changeNotes.trim();

        if (nextNotes && nextNotes !== previousNotes) {
            notifyChangeNotesOnUpdate(clientId, before, data.updatedBy, nextNotes).catch((error) => {
                console.warn('Failed to queue change-notes update notification email:', error);
            });
        }
    }
}

export async function deletePost(clientId: string, postId: string): Promise<void> {
    await deleteDoc(postDoc(clientId, postId));
    await renumberPosts(clientId);
}
