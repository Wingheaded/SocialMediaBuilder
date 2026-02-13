// PostDetailDrawer — wraps Drawer + PostForm for viewing/editing/creating a post
import { useEffect, useState } from 'react';
import { addDoc, collection, onSnapshot, orderBy, query, serverTimestamp } from 'firebase/firestore';
import { Drawer } from '../common/Drawer';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { PostForm } from './PostForm';
import { useToast } from '../common/Toast';
import { useAuth } from '../../contexts/AuthContext';
import { useWorkspace } from '../../contexts/WorkspaceContext';
import { canWritePostStatus, getAvailableStatusTransitions } from '../../permissions/postTransitions';
import { db } from '../../lib/firebase';
import type { Post, PostComment } from '../../types';
import './PostDetailDrawer.css';

interface PostDetailDrawerProps {
    open: boolean;
    post?: Post | null;
    initialDate?: Date | null;
    mode?: 'create' | 'edit' | 'view';
    onClose: () => void;
    onSave: (data: Omit<Post, 'id' | 'createdAt' | 'updatedAt'>) => Promise<string | void>;
    onUpdate: (postId: string, updates: Partial<Post>) => Promise<void>;
    onDelete?: (postId: string) => Promise<void>;
}

export function PostDetailDrawer({ open, post, initialDate, mode = 'create', onClose, onSave, onUpdate, onDelete }: PostDetailDrawerProps) {
    const [saving, setSaving] = useState(false);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    const [comments, setComments] = useState<PostComment[]>([]);
    const [commentDraft, setCommentDraft] = useState('');
    const [commentSubmitting, setCommentSubmitting] = useState(false);
    const [transitioningTo, setTransitioningTo] = useState<string | null>(null);
    const [showRejectComposer, setShowRejectComposer] = useState(false);
    const [rejectReason, setRejectReason] = useState('');
    const { toast } = useToast();
    const { user } = useAuth();
    const { clientId, role } = useWorkspace();

    const isNew = !post;
    const readOnly = mode === 'view';
    const canWriteComments = canWritePostStatus(role);
    const canUseApprovalActions = !isNew && !readOnly && canWritePostStatus(role);
    const availableTransitions = post ? getAvailableStatusTransitions(role, post.status) : [];
    const canSendForApproval = availableTransitions.includes('pending_approval') && post?.status !== 'pending_approval';
    const canApprove = availableTransitions.includes('approved') && post?.status !== 'approved';
    const canReject = availableTransitions.includes('rejected') && post?.status !== 'rejected';
    const title = isNew
        ? 'New Post'
        : readOnly
            ? `View — ${post?.postId || post?.title}`
            : `Edit — ${post?.postId || post?.title}`;

    useEffect(() => {
        if (!open || !post || !clientId) {
            setComments([]);
            return;
        }

        const commentsQuery = query(
            collection(db, 'clients', clientId, 'posts', post.id, 'comments'),
            orderBy('createdAt', 'asc')
        );

        const unsubscribe = onSnapshot(commentsQuery, (snapshot) => {
            const rows = snapshot.docs.map((commentDoc) => {
                const data = commentDoc.data();
                return {
                    id: commentDoc.id,
                    message: data.message || '',
                    createdBy: data.createdBy || '',
                    createdByEmail: data.createdByEmail || undefined,
                    createdByName: data.createdByName || undefined,
                    createdAt: data.createdAt?.toDate?.() || undefined,
                } as PostComment;
            });

            setComments(rows);
        });

        return unsubscribe;
    }, [clientId, open, post]);

    const handleSave = async (formData: Omit<Post, 'id' | 'createdAt' | 'createdBy' | 'updatedAt' | 'updatedBy'>) => {
        setSaving(true);
        try {
            if (readOnly) return;

            const nextNotes = formData.changeNotes?.trim() || '';
            const previousNotes = post?.changeNotes?.trim() || '';
            const shouldAnnounceChangeNotesEmail = isNew
                ? nextNotes.length > 0
                : nextNotes.length > 0 && nextNotes !== previousNotes;

            if (isNew) {
                await onSave({
                    ...formData,
                    createdBy: user?.uid || '',
                    updatedBy: user?.uid || '',
                });
                toast('Post created successfully');
                if (shouldAnnounceChangeNotesEmail) {
                    toast('Email sent to admins/editors about the change notes');
                }
            } else {
                await onUpdate(post!.id, {
                    ...formData,
                    updatedBy: user?.uid || '',
                });
                toast('Post updated successfully');
                if (shouldAnnounceChangeNotesEmail) {
                    toast('Email sent to admins/editors about the change notes');
                }
            }
            onClose();
        } catch (err) {
            console.error('Save error:', err);
            toast(err instanceof Error ? err.message : 'Failed to save post', 'error');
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

    const handleAddComment = async () => {
        if (!post || !clientId || !canWriteComments) return;

        const message = commentDraft.trim();
        if (!message) return;

        setCommentSubmitting(true);
        try {
            await addDoc(collection(db, 'clients', clientId, 'posts', post.id, 'comments'), {
                message,
                createdBy: user?.uid || '',
                createdByEmail: user?.email || null,
                createdByName: user?.displayName || null,
                createdAt: serverTimestamp(),
            });
            setCommentDraft('');
        } catch (error) {
            console.error('Failed to add comment:', error);
            toast('Failed to add comment', 'error');
        } finally {
            setCommentSubmitting(false);
        }
    };

    const runStatusTransition = async (nextStatus: 'pending_approval' | 'approved' | 'rejected', reason?: string) => {
        if (!post) return;

        setTransitioningTo(nextStatus);
        try {
            await onUpdate(post.id, {
                status: nextStatus,
                changeNotes: nextStatus === 'rejected' ? reason || post.changeNotes || '' : post.changeNotes || '',
                updatedBy: user?.uid || '',
            });

            toast(`Post moved to ${nextStatus.replace('_', ' ')}`);
            if (nextStatus === 'rejected') {
                setShowRejectComposer(false);
                setRejectReason('');
            }
        } catch (error) {
            console.error('Failed status transition:', error);
            toast(error instanceof Error ? error.message : 'Failed to update status', 'error');
        } finally {
            setTransitioningTo(null);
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
                    readOnly={readOnly}
                />

                {canUseApprovalActions && (
                    <section className="post-approval-actions">
                        <h4>Approval Actions</h4>
                        <div className="post-approval-actions-row">
                            {canSendForApproval && (
                                <button
                                    type="button"
                                    className="btn btn--secondary"
                                    onClick={() => runStatusTransition('pending_approval')}
                                    disabled={Boolean(transitioningTo) || saving}
                                >
                                    {transitioningTo === 'pending_approval' ? 'Sending...' : 'Send for Approval'}
                                </button>
                            )}
                            {canApprove && (
                                <button
                                    type="button"
                                    className="btn btn--secondary"
                                    onClick={() => runStatusTransition('approved')}
                                    disabled={Boolean(transitioningTo) || saving}
                                >
                                    {transitioningTo === 'approved' ? 'Approving...' : 'Approve'}
                                </button>
                            )}
                            {canReject && (
                                <button
                                    type="button"
                                    className="btn btn--secondary btn--danger-outline"
                                    onClick={() => setShowRejectComposer((prev) => !prev)}
                                    disabled={Boolean(transitioningTo) || saving}
                                >
                                    Reject
                                </button>
                            )}
                        </div>

                        {showRejectComposer && (
                            <div className="post-reject-composer">
                                <label className="form-label">Rejection reason</label>
                                <textarea
                                    className="form-textarea"
                                    rows={3}
                                    value={rejectReason}
                                    onChange={(event) => setRejectReason(event.target.value)}
                                    placeholder="Describe what needs to be changed before approval..."
                                />
                                <div className="post-reject-actions">
                                    <button
                                        type="button"
                                        className="btn btn--secondary"
                                        onClick={() => {
                                            setShowRejectComposer(false);
                                            setRejectReason('');
                                        }}
                                        disabled={transitioningTo === 'rejected'}
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="button"
                                        className="btn btn--danger"
                                        onClick={() => runStatusTransition('rejected', rejectReason.trim())}
                                        disabled={!rejectReason.trim() || transitioningTo === 'rejected'}
                                    >
                                        {transitioningTo === 'rejected' ? 'Rejecting...' : 'Confirm Reject'}
                                    </button>
                                </div>
                            </div>
                        )}
                    </section>
                )}

                {!readOnly && !isNew && onDelete && (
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

                {!isNew && (
                    <section className="post-comments">
                        <h4>Feedback Thread</h4>

                        {comments.length === 0 ? (
                            <p className="post-comments-empty">No comments yet.</p>
                        ) : (
                            <div className="post-comments-list">
                                {comments.map((comment) => (
                                    <article key={comment.id} className="post-comment-item">
                                        <div className="post-comment-meta">
                                            <span>{comment.createdByName || comment.createdByEmail || 'Team member'}</span>
                                            <span>{comment.createdAt ? comment.createdAt.toLocaleString('pt-PT') : 'Now'}</span>
                                        </div>
                                        <p>{comment.message}</p>
                                    </article>
                                ))}
                            </div>
                        )}

                        {canWriteComments ? (
                            <div className="post-comments-form">
                                <textarea
                                    className="form-textarea"
                                    value={commentDraft}
                                    onChange={(event) => setCommentDraft(event.target.value)}
                                    placeholder="Add feedback for this post..."
                                    rows={3}
                                />
                                <button
                                    type="button"
                                    className="btn btn--secondary"
                                    onClick={handleAddComment}
                                    disabled={commentSubmitting || !commentDraft.trim()}
                                >
                                    {commentSubmitting ? 'Posting...' : 'Add Comment'}
                                </button>
                            </div>
                        ) : (
                            <p className="post-comments-empty">Only admins and editors can add comments.</p>
                        )}
                    </section>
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
