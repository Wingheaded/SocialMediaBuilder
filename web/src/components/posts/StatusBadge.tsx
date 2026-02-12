// StatusBadge — color-coded pill for post status
import type { PostStatus } from '../../types';
import { STATUS_CONFIG } from '../../types';
import './StatusBadge.css';

interface StatusBadgeProps {
    status: PostStatus;
    size?: 'sm' | 'md';
}

export function StatusBadge({ status, size = 'md' }: StatusBadgeProps) {
    const config = STATUS_CONFIG[status];

    return (
        <span
            className={`status-badge status-badge--${size}`}
            style={{
                '--badge-color': config.color,
                '--badge-bg': config.bgColor,
            } as React.CSSProperties}
        >
            <span className="status-badge-dot" />
            {config.label}
        </span>
    );
}
