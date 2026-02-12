import { Link } from 'react-router-dom';
import { StatusBadge } from '../posts/StatusBadge';
import type { Post } from '../../types';
import './RecentActivity.css';

interface RecentActivityProps {
    posts: Post[];
}

export function RecentActivity({ posts }: RecentActivityProps) {
    if (posts.length === 0) {
        return (
            <div className="recent-activity-empty">
                <p>No recent activity</p>
            </div>
        );
    }

    return (
        <div className="recent-activity-list">
            {posts.map(post => (
                <div key={post.id} className="activity-item">
                    <div className="activity-icon">
                        {/* Placeholder for activity icon, maybe based on action */}
                        <div className="activity-dot" />
                    </div>
                    <div className="activity-content">
                        <div className="activity-header">
                            <span className="activity-title">{post.title}</span>
                            <span className="activity-time">
                                {post.updatedAt?.toLocaleDateString()}
                            </span>
                        </div>
                        <div className="activity-details">
                            <StatusBadge status={post.status} size="sm" />
                            <span className="activity-platform">{post.platform}</span>
                        </div>
                    </div>
                </div>
            ))}
            <Link to="/posts" className="view-all-link">
                View All Activity
            </Link>
        </div>
    );
}
