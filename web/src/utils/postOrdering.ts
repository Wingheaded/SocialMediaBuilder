import type { Post } from '../types';

function toMillis(value: Date | null | undefined): number {
    if (!value) return 0;
    const date = new Date(value);
    const millis = date.getTime();
    return Number.isNaN(millis) ? 0 : millis;
}

export function formatPostIdFromIndex(index: number): string {
    const safeIndex = Math.max(1, Math.floor(index));
    return `P${String(safeIndex).padStart(3, '0')}`;
}

export function sortPostsChronologically(posts: Post[]): Post[] {
    return [...posts].sort((a, b) => {
        const dateA = toMillis(a.scheduledFor || null);
        const dateB = toMillis(b.scheduledFor || null);

        if (dateA > 0 && dateB > 0) {
            if (dateA !== dateB) return dateA - dateB;
            return (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0);
        }

        if (dateA > 0) return -1;
        if (dateB > 0) return 1;

        return (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0);
    });
}

export function arePostIdsSequential(posts: Post[]): boolean {
    const orderedPosts = sortPostsChronologically(posts);
    return orderedPosts.every((post, index) => post.postId === formatPostIdFromIndex(index + 1));
}
