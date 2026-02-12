// PostsListView — main Posts page with filters, search, table, and drawer
import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { usePosts } from '../../hooks/usePosts';
import { usePostDrawer } from '../../contexts/PostDrawerContext';
import { PostFilters } from './PostFilters';
import { PostsTable } from './PostsTable';
import { SearchInput } from '../common/SearchInput';
import type { PostFilters as Filters, Post } from '../../types';
import './PostsListView.css';

export function PostsListView() {
    const location = useLocation();
    const [filters, setFilters] = useState<Filters>({});

    // Parse URL params on mount
    useEffect(() => {
        const params = new URLSearchParams(location.search);
        const status = params.get('status');
        if (status === 'overdue') {
            setFilters(prev => ({ ...prev, status: undefined, overdue: true }));
        } else if (status) {
            setFilters(prev => ({ ...prev, status: status as any, overdue: undefined }));
        }
    }, [location.search]);
    const { posts, loading, error } = usePosts(filters);
    const { openCreate, openEdit } = usePostDrawer();

    const handleSearch = (search: string) => {
        setFilters(prev => ({ ...prev, search: search || undefined }));
    };

    const handleRowClick = (post: Post) => {
        openEdit(post);
    };

    const handleNewPost = () => {
        openCreate();
    };

    return (
        <div className="posts-view">
            {/* Toolbar */}
            <div className="posts-toolbar">
                <div className="posts-toolbar-left">
                    <PostFilters filters={filters} onChange={setFilters} />
                </div>
                <div className="posts-toolbar-right">
                    <SearchInput
                        value={filters.search || ''}
                        onChange={handleSearch}
                        placeholder="Search posts..."
                    />
                    <span className="posts-count">
                        {loading ? '...' : `${posts.length} post${posts.length !== 1 ? 's' : ''}`}
                    </span>
                    <button className="btn btn--primary" onClick={handleNewPost}>
                        + New Post
                    </button>
                </div>
            </div>

            {/* Error banner */}
            {error && (
                <div className="posts-error">
                    <strong>Error:</strong> {error}
                </div>
            )}

            {/* Table */}
            <PostsTable
                posts={posts}
                loading={loading}
                onRowClick={handleRowClick}
            />
        </div>
    );
}
