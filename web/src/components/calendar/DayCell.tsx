// DayCell — Individual calendar day
import { format } from 'date-fns';
import { useBrands } from '../../hooks/useBrands';
import type { Post } from '../../types';
import './DayCell.css';

interface DayCellProps {
    date: Date;
    posts: Post[];
    isCurrentMonth: boolean;
    isToday: boolean;
    onPostClick: (post: Post) => void;
    onDayClick: (date: Date) => void;
    canCreatePosts: boolean;
}

function PostChip({ post, onClick }: { post: Post; onClick: (e: React.MouseEvent) => void }) {
    const { brands } = useBrands();
    const brand = brands.find(b => b.id === post.brandId);

    // Determine color based on status or brand? 
    // PRD says "color-coded chips by brand" in task.md, but let's stick to status or brand color.
    // Let's use brand color for the border/dot, and status style for opacity/background?
    // Actually, simple colored pills by brand is easiest to distinguish visually.

    const brandColor = brand?.color || 'var(--text-muted)';

    return (
        <div
            className={`post-chip post-chip--${post.status}`}
            onClick={onClick}
            title={`${post.title} (${brand?.name})`}
            style={{ borderLeftColor: brandColor }}
        >
            <span className="post-chip-time">
                {/* If we had time data, we'd show it here. For now, maybe platform icon? */}
                {post.platform.slice(0, 2)}
            </span>
            <span className="post-chip-title">{post.title}</span>
        </div>
    );
}

export function DayCell({ date, posts, isCurrentMonth, isToday, onPostClick, onDayClick, canCreatePosts }: DayCellProps) {
    return (
        <div
            className={`day-cell ${!isCurrentMonth ? 'day-cell--outside' : ''} ${isToday ? 'day-cell--today' : ''} ${!canCreatePosts ? 'day-cell--readonly' : ''}`}
            onClick={() => {
                if (!canCreatePosts) return;
                onDayClick(date);
            }}
        >
            <div className="day-header">
                <span className="day-number">{format(date, 'd')}</span>
                {/* Only show 'Add' on hover? or clickable area is the whole cell */}
            </div>

            <div className="day-content">
                {posts.map(post => (
                    <PostChip
                        key={post.id}
                        post={post}
                        onClick={(e) => {
                            e.stopPropagation();
                            onPostClick(post);
                        }}
                    />
                ))}
            </div>
        </div>
    );
}
