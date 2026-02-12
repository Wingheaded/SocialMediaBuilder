// PostsTable — spreadsheet-like data table for posts
import { useEffect, useState } from 'react';
import { useBrands } from '../../hooks/useBrands';
import { StatusBadge } from './StatusBadge';
import type { Post } from '../../types';
import { PostPreviewCard } from './PostPreviewCard';
import './PostsTable.css';

function FormatIcon({ format }: { format: string }) {
    const size = 18;
    const props = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

    switch (format) {
        case 'reel': return ( // Reel = film/clapperboard
            <svg {...props}>
                <rect x="2" y="2" width="20" height="20" rx="2.18" ry="2.18" />
                <path d="M7 2v20" /><path d="M17 2v20" />
                <path d="M2 12h20" /><path d="M2 7h5" /><path d="M2 17h5" />
                <path d="M17 7h5" /><path d="M17 17h5" />
            </svg>
        );
        case 'video': return ( // Video = camera
            <svg {...props}>
                <path d="m22 8-6 4 6 4V8Z" />
                <rect width="14" height="12" x="2" y="6" rx="2" ry="2" />
            </svg>
        );
        case 'image': return ( // Image = photo
            <svg {...props}>
                <rect width="18" height="18" x="3" y="3" rx="2" ry="2" />
                <circle cx="9" cy="9" r="2" />
                <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />
            </svg>
        );
        case 'story': return ( // Story = smartphone
            <svg {...props}>
                <rect width="14" height="20" x="5" y="2" rx="2" ry="2" />
                <path d="M12 18h.01" />
            </svg>
        );
        case 'carousel': return ( // Carousel = layers/stack
            <svg {...props}>
                <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z" />
            </svg>
        );
        case 'text': return ( // Text = document lines
            <svg {...props}>
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
                <path d="M14 2v6h6" />
                <path d="M16 13H8" /><path d="M16 17H8" /><path d="M10 9H8" />
            </svg>
        );
        default: return ( // Default = link
            <svg {...props}>
                <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
            </svg>
        );
    }
}

interface PostsTableProps {
    posts: Post[];
    loading: boolean;
    onRowClick?: (post: Post) => void;
}

interface TooltipState {
    post: Post | null;
    brandName: string;
}

function TooltipPortal({
    post,
    brandName,
    onClose,
}: {
    post: Post;
    brandName: string;
    onClose: () => void;
}) {
    return (
        <div className="copy-tooltip-overlay" onClick={onClose}>
            <div className="copy-tooltip-fixed" onClick={e => e.stopPropagation()}>
                <PostPreviewCard post={post} brandName={brandName} />
            </div>
        </div>
    );
}

function formatDate(date: Date | null | undefined): string {
    if (!date) return '—';
    return new Intl.DateTimeFormat('pt-PT', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    }).format(date);
}

function PlatformIcon({ platform }: { platform: string }) {
    if (!platform) return null; // Safety check

    const icons: Record<string, string> = {
        linkedin: 'Li',
        instagram: 'Ig',
        facebook: 'Fb',
        tiktok: 'Tk',
        youtube: 'Yt',
    };
    return (
        <span className={`platform-icon platform-icon--${platform.toLowerCase()}`} title={platform}>
            {icons[platform.toLowerCase()] || platform.slice(0, 2)}
        </span>
    );
}

export function PostsTable({ posts, loading, onRowClick }: PostsTableProps) {
    const { brands } = useBrands();
    const [tooltip, setTooltip] = useState<TooltipState>({ post: null, brandName: '' });

    const brandMap = new Map(brands.map(b => [b.id, b]));

    const getBrandName = (brandId: string) => brandMap.get(brandId)?.name || '—';
    const getBrandColor = (brandId: string) => brandMap.get(brandId)?.color || 'var(--text-muted)';

    const showTooltip = (post: Post) => {
        setTooltip({
            post,
            brandName: getBrandName(post.brandId),
        });
    };

    const closeTooltip = () => setTooltip({ post: null, brandName: '' });

    useEffect(() => {
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                closeTooltip();
            }
        };

        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, []);

    if (loading) {
        return (
            <div className="posts-table-loading">
                {Array.from({ length: 6 }).map((_, i) => (
                        <div key={i} className="skeleton-row">
                            <div className="skeleton-cell" style={{ width: '60px' }} />
                            <div className="skeleton-cell" style={{ width: '80px' }} />
                            <div className="skeleton-cell" style={{ width: '80px' }} />
                            <div className="skeleton-cell" style={{ width: '60px' }} />
                            <div className="skeleton-cell" style={{ flex: 1 }} />
                            <div className="skeleton-cell" style={{ width: '90px' }} />
                            <div className="skeleton-cell" style={{ width: '80px' }} />
                            <div className="skeleton-cell" style={{ width: '90px' }} />
                        </div>
                    ))}
            </div>
        );
    }

    if (posts.length === 0) {
        return (
            <div className="posts-table-empty">
                <div className="posts-table-empty-icon">
                    <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M12 20h9" />
                        <path d="M16.376 3.622a1 1 0 0 1 3.002 3.002L7.368 18.635a2 2 0 0 1-.855.506l-2.872.838a.5.5 0 0 1-.62-.62l.838-2.872a2 2 0 0 1 .506-.854z" />
                    </svg>
                </div>
                <h3>No posts found</h3>
                <p>Try adjusting your filters or create a new post to get started.</p>
            </div>
        );
    }

    return (
        <div className="posts-table-wrapper">
            <table className="posts-table">
                <thead>
                    <tr>
                        <th className="col-id">ID</th>
                        <th className="col-platform">Platform</th>
                        <th className="col-brand">Brand</th>
                        <th className="col-title">Title</th>
                        <th className="col-preview">Preview</th>
                        <th className="col-media">Media</th>
                        <th className="col-status">Status</th>
                        <th className="col-link">Link</th>
                        <th className="col-date">Scheduled</th>
                    </tr>
                </thead>
                <tbody>
                    {posts.map(post => (
                        <tr
                            key={post.id}
                            className="posts-table-row"
                            onClick={() => onRowClick?.(post)}
                        >
                            <td className="col-id">
                                <span className="post-id">{post.postId}</span>
                            </td>
                            <td className="col-platform">
                                <PlatformIcon platform={post.platform} />
                            </td>
                            <td className="col-brand">
                                <div className="brand-cell">
                                    <span
                                        className="brand-dot"
                                        style={{ background: getBrandColor(post.brandId) }}
                                    />
                                    <span className="brand-name">{getBrandName(post.brandId)}</span>
                                </div>
                            </td>

                            <td className="col-title">
                                <div className="title-cell">
                                    <span className="post-title">{post.title}</span>
                                    {post.copy && (
                                        <span className="post-copy-preview">
                                            {post.copy.slice(0, 80)}{post.copy.length > 80 ? '…' : ''}
                                        </span>
                                    )}
                                </div>
                            </td>
                            <td className="col-preview">
                                <button
                                    type="button"
                                    className="preview-btn"
                                    aria-label={`Preview ${post.postId}`}
                                    title="Preview post"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        if (tooltip.post?.id === post.id) {
                                            closeTooltip();
                                            return;
                                        }
                                        showTooltip(post);
                                    }}
                                >
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                        <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
                                        <circle cx="12" cy="12" r="3" />
                                    </svg>
                                </button>
                            </td>
                            <td className="col-media">
                                {post.media?.url ? (
                                    <a
                                        href={post.media.url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="media-link"
                                        title={post.media.name || 'Open media'}
                                        onClick={e => e.stopPropagation()}
                                    >
                                        <FormatIcon format={post.format} />
                                    </a>
                                ) : (
                                    <span className="media-empty">—</span>
                                )}
                            </td>
                            <td className="col-status">
                                {post.status === 'scheduled' && post.scheduledFor && new Date(post.scheduledFor) < new Date() ? (
                                    <div className="status-overdue">
                                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                            <circle cx="12" cy="12" r="10"></circle>
                                            <line x1="12" y1="8" x2="12" y2="12"></line>
                                            <line x1="12" y1="16" x2="12.01" y2="16"></line>
                                        </svg>
                                        <span>Overdue</span>
                                    </div>
                                ) : (
                                    <StatusBadge status={post.status} size="sm" />
                                )}
                            </td>
                            <td className="col-link">
                                {post.publishedUrl && post.status === 'posted' ? (
                                    <a
                                        href={post.publishedUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="post-link-icon"
                                        title="View live post"
                                        onClick={e => e.stopPropagation()}
                                    >
                                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                            <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                                            <polyline points="15 3 21 3 21 9" />
                                            <line x1="10" y1="14" x2="21" y2="3" />
                                        </svg>
                                    </a>
                                ) : (
                                    <span className="post-link-empty">—</span>
                                )}
                            </td>
                            <td className="col-date">
                                {formatDate(post.scheduledFor)}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
            {tooltip.post && (
                <TooltipPortal
                    post={tooltip.post}
                    brandName={tooltip.brandName}
                    onClose={closeTooltip}
                />
            )}
        </div>
    );
}
