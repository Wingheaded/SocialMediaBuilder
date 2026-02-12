// CalendarView — Main calendar page
import { useState } from 'react';
import { addMonths, subMonths } from 'date-fns';
import { usePosts } from '../../hooks/usePosts';
import { usePostDrawer } from '../../contexts/PostDrawerContext';
import { CalendarHeader } from './CalendarHeader';
import { CalendarGrid } from './CalendarGrid';
import type { Post } from '../../types';
import './CalendarView.css';

export function CalendarView() {
    const [currentDate, setCurrentDate] = useState(new Date());

    // We fetch ALL posts (client-side filtering is fast enough for MVP)
    // Optimization: In a real app, we'd filter query by date range
    const { posts, loading } = usePosts();
    const { openCreate, openEdit } = usePostDrawer();

    const handlePrevMonth = () => setCurrentDate(subMonths(currentDate, 1));
    const handleNextMonth = () => setCurrentDate(addMonths(currentDate, 1));
    const handleToday = () => setCurrentDate(new Date());

    const handlePostClick = (post: Post) => {
        openEdit(post);
    };

    const handleDayClick = (date: Date) => {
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
            />
        </div>
    );
}
