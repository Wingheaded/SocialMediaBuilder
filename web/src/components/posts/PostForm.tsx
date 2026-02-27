// PostForm — full post editing form
import { useState, useEffect, useCallback } from 'react';
import { useBrands } from '../../hooks/useBrands';
import { useWorkspace } from '../../contexts/WorkspaceContext';
import { getAvailableStatusTransitions } from '../../permissions/postTransitions';
import { StatusBadge } from './StatusBadge';
import { validatePost } from '../../utils/validation';
import { MONTHS } from '../../types';
import type { Post, PostStatus, PostFormat, Platform } from '../../types';
import { RegenerateModal } from '../ai-generator/RegenerateModal';
import { geminiService } from '../../services/gemini';
import { InputType } from '../ai-generator/types';
import './PostForm.css';

type FormData = Omit<Post, 'id' | 'createdAt' | 'createdBy' | 'updatedAt' | 'updatedBy'>;

const PLATFORM_OPTIONS: { value: Platform; label: string }[] = [
    { value: 'linkedin', label: 'LinkedIn' },
    { value: 'instagram', label: 'Instagram' },
    { value: 'facebook', label: 'Facebook' },
    { value: 'tiktok', label: 'TikTok' },
    { value: 'youtube', label: 'YouTube' },
];

const FORMAT_OPTIONS: { value: PostFormat; label: string }[] = [
    { value: 'image', label: 'Image' },
    { value: 'video', label: 'Video' },
    { value: 'carousel', label: 'Carousel' },
    { value: 'reel', label: 'Reel' },
    { value: 'story', label: 'Story' },
    { value: 'text', label: 'Text' },
];

const STATUS_OPTIONS: { value: PostStatus; label: string }[] = [
    { value: 'draft', label: 'Draft' },
    { value: 'ready', label: 'Ready' },
    { value: 'pending_approval', label: 'Pending Approval' },
    { value: 'approved', label: 'Approved' },
    { value: 'rejected', label: 'Rejected' },
    { value: 'scheduled', label: 'Scheduled' },
    { value: 'posted', label: 'Posted' },
    { value: 'error', label: 'Error' },
];

interface PostFormProps {
    post?: Post;
    onSave: (data: FormData) => Promise<void>;
    onCancel: () => void;
    saving?: boolean;
    initialDate?: Date | null;
    readOnly?: boolean;
}

function toDateInputValue(date: Date | null | undefined): string {
    if (!date) return '';
    const d = new Date(date);
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 16);
}

function fromDateInputValue(val: string): Date | null {
    return val ? new Date(val) : null;
}

export function PostForm({ post, onSave, onCancel, saving, initialDate, readOnly = false }: PostFormProps) {
    const { brands } = useBrands();
    const { role } = useWorkspace();

    const [form, setForm] = useState<FormData>(() => ({
        postId: post?.postId || '',
        month: post?.month || '',
        platform: post?.platform || 'linkedin',
        format: post?.format || 'image',
        brandId: post?.brandId || '',
        title: post?.title || '',
        copy: post?.copy || '',
        status: post?.status || 'draft',
        scheduledFor: post?.scheduledFor || null,
        postedAt: post?.postedAt || null,
        publishedUrl: post?.publishedUrl || '',
        error: post?.error || '',
        changeNotes: post?.changeNotes || '',
        media: post?.media || undefined,
    }));

    const [errors, setErrors] = useState<Record<string, string>>({});
    const [touched, setTouched] = useState<Set<string>>(new Set());
    const [copied, setCopied] = useState(false);
    const [aiModalOpen, setAiModalOpen] = useState(false);
    const [aiRegenerating, setAiRegenerating] = useState(false);
    const { clientId } = useWorkspace();

    useEffect(() => {
        if (post) {
            setForm({
                postId: post.postId || '',
                month: post.month || '',
                platform: post.platform || 'linkedin',
                format: post.format || 'image',
                brandId: post.brandId || '',
                title: post.title || '',
                copy: post.copy || '',
                status: post.status || 'draft',
                scheduledFor: post.scheduledFor || null,
                postedAt: post.postedAt || null,
                publishedUrl: post.publishedUrl || '',
                error: post.error || '',
                changeNotes: post.changeNotes || '',
                media: post.media || undefined,
            });
        } else {
            // Determine initial month from initialDate if present
            let initMonth = '';
            if (initialDate) {
                // MONTHS are 0-indexed in JS Date, but our array is 0-indexed strings.
                // e.g. Jan = 0 -> MONTHS[0]
                const mIndex = initialDate.getMonth();
                if (mIndex >= 0 && mIndex < MONTHS.length) {
                    initMonth = MONTHS[mIndex];
                }
            }

            setForm({
                postId: '',
                month: initMonth,
                platform: 'linkedin',
                format: 'image',
                brandId: '',
                title: '',
                copy: '',
                status: initialDate ? 'scheduled' : 'draft',
                scheduledFor: initialDate || null,
                postedAt: null,
                publishedUrl: '',
                error: '',
                changeNotes: '',
                media: undefined,
            });
        }
        setErrors({});
        setTouched(new Set());
    }, [post, initialDate]);

    const updateField = <K extends keyof FormData>(key: K, value: FormData[K]) => {
        setForm(prev => ({ ...prev, [key]: value }));
        setTouched(prev => new Set(prev).add(key));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (readOnly) return;

        const validationErrors = validatePost(form);
        if (validationErrors.length > 0) {
            const errMap: Record<string, string> = {};
            validationErrors.forEach(v => { errMap[v.field] = v.message; });
            setErrors(errMap);
            setTouched(new Set(validationErrors.map(v => v.field)));
            return;
        }

        setErrors({});
        await onSave(form);
    };

    const fieldError = (field: string) =>
        touched.has(field) && errors[field] ? errors[field] : null;

    const isNew = !post;
    const transitionBaseStatus: PostStatus = post?.status || 'draft';
    const allowedStatuses = new Set(getAvailableStatusTransitions(role, transitionBaseStatus));

    const copyToClipboard = async () => {
        if (!form.copy) return;
        try {
            await navigator.clipboard.writeText(form.copy);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch (err) {
            console.error('Failed to copy!', err);
        }
    };

    const handleAiRegenerate = useCallback(async (content: string, type: InputType) => {
        setAiRegenerating(true);
        try {
            const result = await geminiService.generateContent({
                workspaceId: clientId,
                content,
                inputType: type,
                platform: form.platform as any,
                strategicGoal: 'onlinePresence',
            });
            const text = typeof result.postContent === 'string'
                ? result.postContent
                : result.postContent.caption;
            updateField('copy', text);
            setAiModalOpen(false);
        } catch (err) {
            console.error('[PostForm] AI regeneration failed:', err);
        } finally {
            setAiRegenerating(false);
        }
    }, [clientId, form.platform, updateField]);

    return (<>
        <form className="post-form" onSubmit={handleSubmit}>
            {readOnly && (
                <div className="post-form-readonly-note">
                    Viewer access: this post is read-only.
                </div>
            )}

            <fieldset className="post-form-fields" disabled={readOnly || saving}>
                {/* ── Identity Row ── */}
                <div className="form-row form-row--2col">
                    <div className="form-group">
                        <label className="form-label">Post ID <span className="required">*</span></label>
                        <input
                            type="text"
                            className={`form-input ${fieldError('postId') ? 'form-input--error' : ''}`}
                            value={form.postId}
                            onChange={e => updateField('postId', e.target.value)}
                            placeholder="P001"
                        />
                        {fieldError('postId') && <span className="form-error">{fieldError('postId')}</span>}
                    </div>
                    <div className="form-group">
                        <label className="form-label">Month <span className="required">*</span></label>
                        <select
                            className={`form-select ${fieldError('month') ? 'form-input--error' : ''}`}
                            value={form.month}
                            onChange={e => updateField('month', e.target.value)}
                        >
                            <option value="">Select month</option>
                            {MONTHS.map(m => <option key={m} value={m}>{m}</option>)}
                        </select>
                        {fieldError('month') && <span className="form-error">{fieldError('month')}</span>}
                    </div>
                </div>

                {/* ── Platform + Format + Brand ── */}
                <div className="form-row form-row--3col">
                    <div className="form-group">
                        <label className="form-label">Platform <span className="required">*</span></label>
                        <select
                            className="form-select"
                            value={form.platform}
                            onChange={e => updateField('platform', e.target.value as Platform)}
                        >
                            {PLATFORM_OPTIONS.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
                        </select>
                    </div>
                    <div className="form-group">
                        <label className="form-label">Format <span className="required">*</span></label>
                        <select
                            className="form-select"
                            value={form.format}
                            onChange={e => updateField('format', e.target.value as PostFormat)}
                        >
                            {FORMAT_OPTIONS.map(f => <option key={f.value} value={f.value}>{f.label}</option>)}
                        </select>
                    </div>
                    <div className="form-group">
                        <label className="form-label">Brand <span className="required">*</span></label>
                        <select
                            className={`form-select ${fieldError('brandId') ? 'form-input--error' : ''}`}
                            value={form.brandId}
                            onChange={e => updateField('brandId', e.target.value)}
                        >
                            <option value="">Select brand</option>
                            {brands.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                        </select>
                        {fieldError('brandId') && <span className="form-error">{fieldError('brandId')}</span>}
                    </div>
                </div>

                {/* ── Title ── */}
                <div className="form-group">
                    <label className="form-label">Title <span className="required">*</span></label>
                    <input
                        type="text"
                        className={`form-input ${fieldError('title') ? 'form-input--error' : ''}`}
                        value={form.title}
                        onChange={e => updateField('title', e.target.value)}
                        placeholder="Post title"
                    />
                    {fieldError('title') && <span className="form-error">{fieldError('title')}</span>}
                </div>

                {/* ── Copy ── */}
                <div className="form-group">
                    <div className="form-label-row">
                        <label className="form-label">Copy</label>
                        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                            {!readOnly && (
                                <button
                                    type="button"
                                    onClick={() => setAiModalOpen(true)}
                                    disabled={saving || aiRegenerating}
                                    title="Regenerate copy with AI"
                                    style={{ background: 'none', border: '1px solid #555', borderRadius: '4px', padding: '4px 8px', cursor: 'pointer', fontSize: '12px', color: '#a78bfa', display: 'flex', alignItems: 'center', gap: '4px' }}
                                >
                                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                                    </svg>
                                    {aiRegenerating ? 'Generating...' : 'AI'}
                                </button>
                            )}
                            {form.copy && (
                                <button
                                    type="button"
                                    className={`btn-icon-copy ${copied ? 'btn-icon-copy--success' : ''}`}
                                    onClick={copyToClipboard}
                                    disabled={readOnly || saving}
                                    title="Copy to clipboard"
                                >
                                    {copied ? (
                                        <>
                                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
                                            Copied!
                                        </>
                                    ) : (
                                        <>
                                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
                                            Copy text
                                        </>
                                    )}
                                </button>
                            )}
                        </div>
                    </div>
                    <textarea
                        className="form-textarea"
                        value={form.copy}
                        onChange={e => updateField('copy', e.target.value)}
                        placeholder="Full post copy..."
                        rows={5}
                    />
                </div>

                {/* ── Media (Google Drive) ── */}
                <div className="form-group">
                    <label className="form-label">
                        <span className="media-label-row">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />
                                <path d="M14 2v4a2 2 0 0 0 2 2h4" />
                            </svg>
                            Media Link
                        </span>
                    </label>
                    <input
                        type="url"
                        className="form-input"
                        value={form.media?.url || ''}
                        onChange={e => {
                            const url = e.target.value;
                            updateField('media', url ? { type: 'drive', url, name: form.media?.name || '' } : undefined);
                        }}
                        placeholder="https://drive.google.com/file/d/..."
                    />
                    {form.media?.url && (
                        <input
                            type="text"
                            className="form-input form-input--compact"
                            value={form.media?.name || ''}
                            onChange={e => updateField('media', { ...form.media!, name: e.target.value })}
                            placeholder="File name (optional, e.g. banner-v2.png)"
                        />
                    )}
                    <span className="form-hint">Paste a Google Drive sharing link to keep media lightweight</span>
                </div>

                {/* ── Status ── */}
                <div className="form-group">
                    <label className="form-label">Status</label>
                    <div className="status-selector">
                        {STATUS_OPTIONS.map(s => (
                            <button
                                key={s.value}
                                type="button"
                                className={`status-option ${form.status === s.value ? 'status-option--active' : ''}`}
                                onClick={() => updateField('status', s.value)}
                                disabled={readOnly || saving || !allowedStatuses.has(s.value)}
                            >
                                <StatusBadge status={s.value} size="sm" />
                            </button>
                        ))}
                    </div>
                    {!isNew && (
                        <span className="form-hint">Some status transitions are restricted by approval workflow rules.</span>
                    )}
                </div>

                {/* ── Conditional status fields ── */}
                {(form.status === 'scheduled' || form.status === 'posted') && (
                    <div className="form-group">
                        <label className="form-label">
                            {form.status === 'scheduled' ? 'Scheduled For' : 'Scheduled For'}
                            {form.status === 'scheduled' && <span className="required">*</span>}
                        </label>
                        <input
                            type="datetime-local"
                            className={`form-input ${fieldError('scheduledFor') ? 'form-input--error' : ''}`}
                            value={toDateInputValue(form.scheduledFor)}
                            onChange={e => updateField('scheduledFor', fromDateInputValue(e.target.value))}
                        />
                        {fieldError('scheduledFor') && <span className="form-error">{fieldError('scheduledFor')}</span>}
                    </div>
                )}

                {form.status === 'posted' && (
                    <>
                        <div className="form-row form-row--2col">
                            <div className="form-group">
                                <label className="form-label">Posted At <span className="required">*</span></label>
                                <input
                                    type="datetime-local"
                                    className={`form-input ${fieldError('postedAt') ? 'form-input--error' : ''}`}
                                    value={toDateInputValue(form.postedAt)}
                                    onChange={e => updateField('postedAt', fromDateInputValue(e.target.value))}
                                />
                                {fieldError('postedAt') && <span className="form-error">{fieldError('postedAt')}</span>}
                            </div>
                            <div className="form-group">
                                <label className="form-label">Published URL <span className="required">*</span></label>
                                <input
                                    type="url"
                                    className={`form-input ${fieldError('publishedUrl') ? 'form-input--error' : ''}`}
                                    value={form.publishedUrl}
                                    onChange={e => updateField('publishedUrl', e.target.value)}
                                    placeholder="https://..."
                                />
                                {fieldError('publishedUrl') && <span className="form-error">{fieldError('publishedUrl')}</span>}
                            </div>
                        </div>
                    </>
                )}

                {form.status === 'error' && (
                    <div className="form-group">
                        <label className="form-label">Error Description <span className="required">*</span></label>
                        <textarea
                            className={`form-textarea ${fieldError('error') ? 'form-input--error' : ''}`}
                            value={form.error}
                            onChange={e => updateField('error', e.target.value)}
                            placeholder="What went wrong..."
                            rows={3}
                        />
                        {fieldError('error') && <span className="form-error">{fieldError('error')}</span>}
                    </div>
                )}

                {/* ── Change Notes ── */}
                <div className="form-group">
                    <label className="form-label">
                        Change Notes
                        {form.status === 'rejected' && <span className="required">*</span>}
                    </label>
                    <textarea
                        className="form-textarea"
                        value={form.changeNotes}
                        onChange={e => updateField('changeNotes', e.target.value)}
                        placeholder="Internal notes about changes..."
                        rows={2}
                    />
                </div>
            </fieldset>

            {/* ── Actions ── */}
            <div className="form-actions">
                <button type="button" className="btn btn--secondary" onClick={onCancel} disabled={saving}>
                    {readOnly ? 'Close' : 'Cancel'}
                </button>
                {!readOnly && (
                    <button type="submit" className="btn btn--primary" disabled={saving}>
                        {saving ? 'Saving...' : isNew ? 'Create Post' : 'Save Changes'}
                    </button>
                )}
            </div>
        </form>

        {/* ── AI Regenerate Modal (Phase 3.7) ── */}
        {
            aiModalOpen && (
                <RegenerateModal
                    isOpen={aiModalOpen}
                    onClose={() => setAiModalOpen(false)}
                    day={form.title || 'Post'}
                    isLoading={aiRegenerating}
                    hasOriginalSource={false}
                    onRandomRegenerate={() => { }}
                    onRegenerateWithOptions={handleAiRegenerate}
                />
            )
        }
    </>
    );
}
