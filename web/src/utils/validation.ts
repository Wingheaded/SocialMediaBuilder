// Post validation logic per PRD §4.7
import type { Post, PostStatus } from '../types';

export interface ValidationError {
    field: string;
    message: string;
}

export function validatePost(post: Partial<Post>): ValidationError[] {
    const errors: ValidationError[] = [];

    // Required fields for all posts
    if (!post.title?.trim()) errors.push({ field: 'title', message: 'Title is required' });
    if (!post.postId?.trim()) errors.push({ field: 'postId', message: 'Post ID is required' });
    if (!post.month) errors.push({ field: 'month', message: 'Month is required' });
    if (!post.platform) errors.push({ field: 'platform', message: 'Platform is required' });
    if (!post.format) errors.push({ field: 'format', message: 'Format is required' });
    if (!post.brandId) errors.push({ field: 'brandId', message: 'Brand is required' });

    // Status-specific validation
    if (post.status === 'scheduled' && !post.scheduledFor) {
        errors.push({ field: 'scheduledFor', message: 'Scheduled date is required for "Scheduled" status' });
    }

    if (post.status === 'posted') {
        if (!post.postedAt) {
            errors.push({ field: 'postedAt', message: 'Posted date is required for "Posted" status' });
        }
        if (!post.publishedUrl?.trim()) {
            errors.push({ field: 'publishedUrl', message: 'Published URL is required for "Posted" status' });
        }
    }

    if (post.status === 'error' && !post.error?.trim()) {
        errors.push({ field: 'error', message: 'Error description is required for "Error" status' });
    }

    if (post.status === 'rejected' && !post.changeNotes?.trim()) {
        errors.push({ field: 'changeNotes', message: 'Change notes are required for "Rejected" status' });
    }

    return errors;
}

export function getStatusWarnings(status: PostStatus, post: Partial<Post>): string[] {
    const warnings: string[] = [];

    if (status === 'ready' && !post.copy?.trim()) {
        warnings.push('Consider adding copy text before marking as Ready');
    }

    if (status === 'scheduled' && !post.scheduledFor) {
        warnings.push('Add a scheduled date to track timing');
    }

    return warnings;
}
