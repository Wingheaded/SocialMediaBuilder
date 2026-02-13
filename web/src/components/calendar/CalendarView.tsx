// CalendarView — Main calendar page
import { useState } from 'react';
import { addMonths, subMonths } from 'date-fns';
import { usePosts } from '../../hooks/usePosts';
import { usePostDrawer } from '../../contexts/PostDrawerContext';
import { useWorkspace } from '../../contexts/WorkspaceContext';
import { canWritePosts } from '../../permissions/acl';
import { CalendarHeader } from './CalendarHeader';
import { CalendarGrid } from './CalendarGrid';
import type { Post } from '../../types';
import './CalendarView.css';

export function CalendarView() {
    const [currentDate, setCurrentDate] = useState(new Date());
    const { role } = useWorkspace();

    // We fetch ALL posts (client-side filtering is fast enough for MVP)
    // Optimization: In a real app, we'd filter query by date range
    const { posts, loading } = usePosts();
    const { openCreate, openEdit, openView } = usePostDrawer();
    const canCreatePosts = canWritePosts(role);

    const handlePrevMonth = () => setCurrentDate(subMonths(currentDate, 1));
    const handleNextMonth = () => setCurrentDate(addMonths(currentDate, 1));
    const handleToday = () => setCurrentDate(new Date());

    const handlePostClick = (post: Post) => {
        if (!canCreatePosts) {
            openView(post);
            return;
        }
        openEdit(post);
    };

    const handleDayClick = (date: Date) => {
        if (!canCreatePosts) return;
        openCreate(date);
    };

    return (
        <div className="calendar-view">
            <CalendarHeader
                currentDate={currentDate}
                onPrev={handlePrevMonth}
                onNext={handleNextMonth}
                onToday={handleToday}
            />

            <CalendarGrid
                currentDate={currentDate}
                posts={posts}
                loading={loading}
                onPostClick={handlePostClick}
                onDayClick={handleDayClick}
                canCreatePosts={canCreatePosts}
            />
        </div>
    );
}
