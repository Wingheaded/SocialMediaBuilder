// PostDetailDrawer — wraps Drawer + PostForm for viewing/editing/creating a post
import { useState } from 'react';
import { Drawer } from '../common/Drawer';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { PostForm } from './PostForm';
import { useToast } from '../common/Toast';
import { useAuth } from '../../contexts/AuthContext';
import type { Post } from '../../types';
import './PostDetailDrawer.css';

interface PostDetailDrawerProps {
    open: boolean;
    post?: Post | null;
    initialDate?: Date | null;
    onClose: () => void;
    onSave: (data: Omit<Post, 'id' | 'createdAt' | 'updatedAt'>) => Promise<string | void>;
    onUpdate: (postId: string, updates: Partial<Post>) => Promise<void>;
    onDelete?: (postId: string) => Promise<void>;
}

export function PostDetailDrawer({ open, post, initialDate, onClose, onSave, onUpdate, onDelete }: PostDetailDrawerProps) {
    const [saving, setSaving] = useState(false);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    const { toast } = useToast();
    const { user } = useAuth();

    const isNew = !post;
    const title = isNew ? 'New Post' : `Edit — ${post?.postId || post?.title}`;

    const handleSave = async (formData: Omit<Post, 'id' | 'createdAt' | 'createdBy' | 'updatedAt' | 'updatedBy'>) => {
        setSaving(true);
        try {
            if (isNew) {
                await onSave({
                    ...formData,
                    createdBy: user?.uid || '',
                    updatedBy: user?.uid || '',
                });
                toast('Post created successfully');
            } else {
                await onUpdate(post!.id, {
                    ...formData,
                    updatedBy: user?.uid || '',
                });
                toast('Post updated successfully');
            }
            onClose();
        } catch (err) {
            console.error('Save error:', err);
            toast('Failed to save post', 'error');
        } finally {
            setSaving(false);
        }
    };

    const handleDeleteConfirmed = async () => {
        if (!post || !onDelete) return;
        setShowDeleteConfirm(false);

        setSaving(true);
        try {
            await onDelete(post.id);
            toast('Post deleted');
            onClose();
        } catch (err) {
            console.error('Delete error:', err);
            toast('Failed to delete post', 'error');
        } finally {
            setSaving(false);
        }
    };

    return (
        <>
            <Drawer open={open} onClose={onClose} title={title}>
                <PostForm
                    post={post || undefined}
                    initialDate={initialDate}
                    onSave={handleSave}
                    onCancel={onClose}
                    saving={saving}
                />
                {!isNew && onDelete && (
                    <div className="post-detail-danger-zone">
                        <button
                            className="btn btn--danger"
                            onClick={() => setShowDeleteConfirm(true)}
                            disabled={saving}
                        >
                            🗑 Delete Post
                        </button>
                    </div>
                )}
            </Drawer>

            <ConfirmDialog
                open={showDeleteConfirm}
                title="Delete Post"
                message={`Are you sure you want to delete "${post?.postId || post?.title}"? This action cannot be undone.`}
                confirmLabel="Yes, Delete"
                cancelLabel="Keep Post"
                variant="danger"
                onConfirm={handleDeleteConfirmed}
                onCancel={() => setShowDeleteConfirm(false)}
            />
        </>
    );
}
