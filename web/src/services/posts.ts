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
import type { Post, PostFilters } from '../types';
import { formatPostIdFromIndex, sortPostsChronologically } from '../utils/postOrdering';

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
    return docRef.id;
}

export async function updatePost(clientId: string, postId: string, updates: Partial<Post>): Promise<void> {
    const { id, ...data } = updates;
    await updateDoc(postDoc(clientId, postId), stripUndefined({
        ...data,
        updatedAt: serverTimestamp(),
    }));

    const shouldRenumber = Object.prototype.hasOwnProperty.call(data, 'scheduledFor')
        || Object.prototype.hasOwnProperty.call(data, 'status');

    if (shouldRenumber) {
        await renumberPosts(clientId);
    }
}

export async function deletePost(clientId: string, postId: string): Promise<void> {
    await deleteDoc(postDoc(clientId, postId));
    await renumberPosts(clientId);
}
