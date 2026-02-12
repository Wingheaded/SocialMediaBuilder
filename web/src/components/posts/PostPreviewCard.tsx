import type { Post } from '../../types';
import './PostPreviewCard.css';

interface PostPreviewCardProps {
    post: Post;
    brandName: string;
}

function formatRelativeTime(date: Date | null | undefined): string {
    if (!date) return 'Now';
    return new Intl.DateTimeFormat('pt-PT', {
        day: '2-digit',
        month: 'short',
    }).format(date);
}

function postCopy(post: Post): string {
    return post.copy?.trim() || post.title || 'No copy available for this post.';
}

function mediaLabel(post: Post): string {
    const format = post.format.charAt(0).toUpperCase() + post.format.slice(1);
    return post.media?.url ? `${format} attached` : `${format} placeholder`;
}

function mediaClass(post: Post): string {
    if (post.format === 'story' || post.format === 'reel') return 'preview-media--vertical';
    if (post.format === 'video') return 'preview-media--video';
    if (post.format === 'carousel') return 'preview-media--carousel';
    return 'preview-media--wide';
}

function PreviewHeader({ post, brandName }: { post: Post; brandName: string }) {
    const initials = brandName?.slice(0, 2).toUpperCase() || 'SM';

    return (
        <header className="preview-header">
            <div className="preview-avatar">{initials}</div>
            <div className="preview-author-meta">
                <div className="preview-author-line">
                    <strong>{brandName}</strong>
                    <span className="preview-platform-tag">{post.platform}</span>
                </div>
                <div className="preview-subline">{formatRelativeTime(post.scheduledFor)} · {post.status}</div>
            </div>
            <button type="button" className="preview-kebab" aria-label="More options">...</button>
        </header>
    );
}

function LinkedInPreview({ post, brandName }: { post: Post; brandName: string }) {
    return (
        <article className="post-preview-card post-preview-card--linkedin">
            <PreviewHeader post={post} brandName={brandName} />
            <div className="preview-copy">{postCopy(post)}</div>
            <div className={`preview-media ${mediaClass(post)}`}>
                <span>{mediaLabel(post)}</span>
            </div>
            <footer className="preview-footer">
                <span>132 reactions</span>
                <span>12 comments</span>
                <span>5 reposts</span>
            </footer>
        </article>
    );
}

function InstagramPreview({ post, brandName }: { post: Post; brandName: string }) {
    return (
        <article className="post-preview-card post-preview-card--instagram">
            <PreviewHeader post={post} brandName={brandName} />
            <div className={`preview-media ${mediaClass(post)}`}>
                <span>{mediaLabel(post)}</span>
            </div>
            <div className="preview-copy preview-copy--compact">{postCopy(post)}</div>
            <footer className="preview-footer">
                <span>Like</span>
                <span>Comment</span>
                <span>Share</span>
            </footer>
        </article>
    );
}

function FacebookPreview({ post, brandName }: { post: Post; brandName: string }) {
    return (
        <article className="post-preview-card post-preview-card--facebook">
            <PreviewHeader post={post} brandName={brandName} />
            <div className="preview-copy">{postCopy(post)}</div>
            <div className={`preview-media ${mediaClass(post)}`}>
                <span>{mediaLabel(post)}</span>
            </div>
            <footer className="preview-footer">
                <span>Like</span>
                <span>Comment</span>
                <span>Send</span>
            </footer>
        </article>
    );
}

function TikTokPreview({ post, brandName }: { post: Post; brandName: string }) {
    return (
        <article className="post-preview-card post-preview-card--tiktok">
            <PreviewHeader post={post} brandName={brandName} />
            <div className="preview-media preview-media--vertical preview-media--dark">
                <span>{mediaLabel(post)}</span>
            </div>
            <div className="preview-copy preview-copy--compact">{postCopy(post)}</div>
            <footer className="preview-footer">
                <span>4.2k likes</span>
                <span>312 comments</span>
                <span>Save</span>
            </footer>
        </article>
    );
}

function YouTubePreview({ post, brandName }: { post: Post; brandName: string }) {
    return (
        <article className="post-preview-card post-preview-card--youtube">
            <div className="preview-media preview-media--video preview-media--dark">
                <span>{mediaLabel(post)}</span>
            </div>
            <PreviewHeader post={post} brandName={brandName} />
            <div className="preview-copy preview-copy--compact">{postCopy(post)}</div>
            <footer className="preview-footer">
                <span>12K views</span>
                <span>98% likes</span>
                <span>Watch later</span>
            </footer>
        </article>
    );
}

export function PostPreviewCard({ post, brandName }: PostPreviewCardProps) {
    if (post.platform === 'instagram') return <InstagramPreview post={post} brandName={brandName} />;
    if (post.platform === 'facebook') return <FacebookPreview post={post} brandName={brandName} />;
    if (post.platform === 'tiktok') return <TikTokPreview post={post} brandName={brandName} />;
    if (post.platform === 'youtube') return <YouTubePreview post={post} brandName={brandName} />;
    return <LinkedInPreview post={post} brandName={brandName} />;
}
