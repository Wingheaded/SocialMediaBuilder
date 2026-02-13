import { useNavigate } from 'react-router-dom';
import { usePosts } from '../../hooks/usePosts';
import { useWorkspace } from '../../contexts/WorkspaceContext';
import { canWritePosts, isReadOnlyRole } from '../../permissions/acl';
import { MetricCard } from './MetricCard';
import { RecentActivity } from './RecentActivity';
import { OverdueAlert } from './OverdueAlert';
import './DashboardView.css';

export function DashboardView() {
    const { posts, loading, error } = usePosts();
    const { role } = useWorkspace();
    const navigate = useNavigate();
    const canManagePosts = canWritePosts(role);
    const isViewerMode = isReadOnlyRole(role);

    // Compute simple metrics
    const totalPosts = posts.length;
    const scheduledCount = posts.filter(p => p.status === 'scheduled').length;
    const postedCount = posts.filter(p => p.status === 'posted').length;
    const pendingApprovalCount = posts.filter(p => p.status === 'pending_approval').length;
    const errorCount = posts.filter(p => p.status === 'error').length;

    // Recent activity: simply the last 5 updated posts
    // (Assuming posts are returned sorted by updatedAt descending or createdAt descending)
    // The usePosts hook sorts by createdAt descending by default in the service, 
    // but RecentActivity might want updatedAt. Let's just slice the first 5 for now.
    const recentPosts = posts.slice(0, 5);

    // Calculate overdue posts
    const now = new Date();
    const overdueCount = posts.filter(p => {
        if (p.status !== 'scheduled' || !p.scheduledFor) return false;
        return new Date(p.scheduledFor) < now;
    }).length;

    if (loading) return <div className="dashboard-loading">Loading dashboard...</div>;
    if (error) return <div className="dashboard-error">Error loading dashboard: {error}</div>;

    return (
        <div className="dashboard-view">
            <h1 className="dashboard-title">Dashboard</h1>
            {isViewerMode && (
                <p className="dashboard-subtitle">Viewer mode: you can review content, but editing is disabled.</p>
            )}

            {canManagePosts && <OverdueAlert count={overdueCount} />}

            <div className="metrics-grid">
                <MetricCard
                    label="Scheduled Posts"
                    value={scheduledCount}
                    icon={
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                            <line x1="16" y1="2" x2="16" y2="6" />
                            <line x1="8" y1="2" x2="8" y2="6" />
                            <line x1="3" y1="10" x2="21" y2="10" />
                        </svg>
                    }
                    color="blue"
                    onClick={canManagePosts ? () => navigate('/posts?status=scheduled') : undefined}
                />
                <MetricCard
                    label="Published Posts"
                    value={postedCount}
                    icon={
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                            <polyline points="22 4 12 14.01 9 11.01" />
                        </svg>
                    }
                    color="green"
                    onClick={canManagePosts ? () => navigate('/posts?status=posted') : undefined}
                />
                <MetricCard
                    label="Pending Approval"
                    value={pendingApprovalCount}
                    icon={
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <circle cx="12" cy="12" r="10" />
                            <path d="M12 6v6l4 2" />
                        </svg>
                    }
                    color="amber"
                    onClick={canManagePosts ? () => navigate('/posts?status=pending_approval') : undefined}
                />
                <MetricCard
                    label="Errors"
                    value={errorCount}
                    icon={
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <circle cx="12" cy="12" r="10" />
                            <line x1="12" y1="8" x2="12" y2="12" />
                            <line x1="12" y1="16" x2="12.01" y2="16" />
                        </svg>
                    }
                    color="red"
                    onClick={canManagePosts ? () => navigate('/posts?status=error') : undefined}
                />
                <MetricCard
                    label="Total Posts"
                    value={totalPosts}
                    icon={
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                            <polyline points="14 2 14 8 20 8" />
                            <line x1="16" y1="13" x2="8" y2="13" />
                            <line x1="16" y1="17" x2="8" y2="17" />
                            <polyline points="10 9 9 9 8 9" />
                        </svg>
                    }
                    color="blue"
                    onClick={() => navigate('/posts')}
                />
            </div>

            <div className="dashboard-section">
                <h2 className="section-title">Recent Activity</h2>
                <div className="section-content">
                    <RecentActivity posts={recentPosts} />
                </div>
            </div>
        </div>
    );
}
