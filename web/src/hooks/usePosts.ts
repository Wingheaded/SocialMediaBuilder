// usePosts — real-time posts with client-side filtering
// Strategy: fetch ALL posts for the client, filter in memory.
// This avoids composite index requirements for every filter combination.
import { useEffect, useState, useCallback, useMemo } from 'react';
import { useRef } from 'react';
import {
    collection,
    query,
    orderBy,
    onSnapshot,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useWorkspace } from '../contexts/WorkspaceContext';
import type { Post, PostFilters } from '../types';
import { createPost, updatePost, deletePost, syncPostIdsToChronologicalOrder } from '../services/posts';
import { arePostIdsSequential, sortPostsChronologically } from '../utils/postOrdering';

export function usePosts(filters?: PostFilters) {
    const { clientId, role } = useWorkspace();
    const [allPosts, setAllPosts] = useState<Post[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const repairingIdsRef = useRef(false);

    // Single subscription — fetch all posts, ordered by createdAt desc
    useEffect(() => {
        if (!clientId) return;

        setLoading(true);
        setError(null);

        const q = query(
            collection(db, 'clients', clientId, 'posts'),
            orderBy('createdAt', 'desc')
        );

        const unsub = onSnapshot(q,
            (snap) => {
                const result = snap.docs.map(d => {
                    const data = d.data();
                    return {
                        id: d.id,
                        ...data,
                        createdAt: data.createdAt?.toDate?.() || new Date(),
                        updatedAt: data.updatedAt?.toDate?.() || undefined,
                        scheduledFor: data.scheduledFor?.toDate?.() || null,
                        postedAt: data.postedAt?.toDate?.() || null,
                    } as Post;
                });

                setAllPosts(result);

                if (
                    role === 'admin'
                    && !repairingIdsRef.current
                    && result.length > 0
                    && !arePostIdsSequential(result)
                ) {
                    repairingIdsRef.current = true;
                    syncPostIdsToChronologicalOrder(clientId)
                        .catch((repairErr) => {
                            console.error('Failed to auto-repair post numbering:', repairErr);
                        })
                        .finally(() => {
                            repairingIdsRef.current = false;
                        });
                }

                setLoading(false);
            },
            (err) => {
                console.error('Posts subscription error:', err);
                setError(err.message);
                setLoading(false);
            }
        );

        return unsub;
    }, [clientId, role]);

    // Client-side filtering — instant, no index needed
    const posts = useMemo(() => {
        let result = allPosts;

        if (filters?.month) result = result.filter(p => p.month === filters.month);
        if (filters?.brandId) result = result.filter(p => p.brandId === filters.brandId);
        if (filters?.overdue) {
            const now = new Date();
            result = result.filter(p => p.status === 'scheduled' && p.scheduledFor && p.scheduledFor < now);
        } else if (filters?.status) {
            result = result.filter(p => p.status === filters.status);
        }

        if (filters?.format) result = result.filter(p => p.format === filters.format);
        if (filters?.platform) result = result.filter(p => p.platform === filters.platform);

        if (filters?.search) {
            const term = filters.search.toLowerCase();
            result = result.filter(p =>
                p.title?.toLowerCase().includes(term) ||
                p.copy?.toLowerCase().includes(term) ||
                p.postId?.toLowerCase().includes(term)
            );
        }

        return sortPostsChronologically(result);
    }, [allPosts, filters?.month, filters?.brandId, filters?.status, filters?.format, filters?.platform, filters?.search, filters?.overdue]);

    const addPost = useCallback(
        (post: Omit<Post, 'id' | 'createdAt' | 'updatedAt'>) => createPost(clientId, post),
        [clientId]
    );

    const editPost = useCallback(
        (postId: string, updates: Partial<Post>) => updatePost(clientId, postId, updates),
        [clientId]
    );

    const removePost = useCallback(
        (postId: string) => deletePost(clientId, postId),
        [clientId]
    );

    return { posts, loading, error, addPost, editPost, removePost };
}
