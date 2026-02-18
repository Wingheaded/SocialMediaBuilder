// DayCell — Individual calendar day
import { useState } from 'react';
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
    onPostDrop: (postId: string, newDate: Date) => void;
    canCreatePosts: boolean;
    weekday?: string;
}

const DRAG_DATA_KEY = 'text/post-id';

function PostChip({
    post,
    onClick,
    canDrag,
}: {
    post: Post;
    onClick: (e: React.MouseEvent) => void;
    canDrag: boolean;
}) {
    const { brands } = useBrands();
    const brand = brands.find(b => b.id === post.brandId);
    const brandColor = brand?.color || 'var(--text-muted)';

    const handleDragStart = (e: React.DragEvent) => {
        e.dataTransfer.setData(DRAG_DATA_KEY, post.id);
        e.dataTransfer.effectAllowed = 'move';
        // Add dragging class after a tick so the chip renders normally while being dragged
        requestAnimationFrame(() => {
            (e.target as HTMLElement).classList.add('post-chip--dragging');
        });
    };

    const handleDragEnd = (e: React.DragEvent) => {
        (e.target as HTMLElement).classList.remove('post-chip--dragging');
    };

    return (
        <div
            className={`post-chip post-chip--${post.status}`}
            onClick={onClick}
            title={`${post.title} (${brand?.name})`}
            style={{ borderLeftColor: brandColor, cursor: canDrag ? 'grab' : 'pointer' }}
            draggable={canDrag}
            onDragStart={canDrag ? handleDragStart : undefined}
            onDragEnd={canDrag ? handleDragEnd : undefined}
        >
            <span className="post-chip-time">
                {post.platform.slice(0, 2)}
            </span>
            <span className="post-chip-title">{post.title}</span>
        </div>
    );
}

export function DayCell({ date, posts, isCurrentMonth, isToday, onPostClick, onDayClick, onPostDrop, canCreatePosts, weekday }: DayCellProps) {
    const [isDragOver, setIsDragOver] = useState(false);

    const handleDragOver = (e: React.DragEvent) => {
        if (!canCreatePosts) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        setIsDragOver(true);
    };

    const handleDragLeave = (e: React.DragEvent) => {
        // Only clear if leaving the cell entirely (not entering a child)
        if (!e.currentTarget.contains(e.relatedTarget as Node)) {
            setIsDragOver(false);
        }
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragOver(false);
        if (!canCreatePosts) return;

        const postId = e.dataTransfer.getData(DRAG_DATA_KEY);
        if (!postId) return;

        // Set time to noon to avoid timezone-related date shifts
        const newDate = new Date(date);
        newDate.setHours(12, 0, 0, 0);
        onPostDrop(postId, newDate);
    };

    return (
        <div
            className={[
                'day-cell',
                !isCurrentMonth ? 'day-cell--outside' : '',
                isToday ? 'day-cell--today' : '',
                !canCreatePosts ? 'day-cell--readonly' : '',
                isDragOver ? 'day-cell--drag-over' : '',
            ].filter(Boolean).join(' ')}
            onClick={() => {
                if (!canCreatePosts) return;
                onDayClick(date);
            }}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
        >
            <div className="day-header">
                <span className="day-number" data-weekday={weekday}>{format(date, 'd')}</span>
            </div>

            <div className="day-content">
                {posts.map(post => (
                    <PostChip
                        key={post.id}
                        post={post}
                        canDrag={canCreatePosts}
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
