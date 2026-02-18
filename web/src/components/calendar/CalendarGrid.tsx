// CalendarGrid — Renders the month grid
import { useMemo } from 'react';
import {
    startOfMonth,
    endOfMonth,
    startOfWeek,
    endOfWeek,
    eachDayOfInterval,
    isSameMonth,
    isSameDay,
    format
} from 'date-fns';
import { DayCell } from './DayCell';
import type { Post } from '../../types';
import './CalendarGrid.css';

interface CalendarGridProps {
    currentDate: Date;
    posts: Post[];
    loading: boolean;
    onPostClick: (post: Post) => void;
    onDayClick: (date: Date) => void;
    onPostDrop: (postId: string, newDate: Date) => void;
    canCreatePosts: boolean;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function CalendarGrid({ currentDate, posts, loading, onPostClick, onDayClick, onPostDrop, canCreatePosts }: CalendarGridProps) {
    // Generate all days to display in the grid
    const days = useMemo(() => {
        const monthStart = startOfMonth(currentDate);
        const monthEnd = endOfMonth(currentDate);
        const startDate = startOfWeek(monthStart);
        const endDate = endOfWeek(monthEnd);

        return eachDayOfInterval({ start: startDate, end: endDate });
    }, [currentDate]);

    // Group posts by date string (YYYY-MM-DD) for O(1) lookup
    const postsByDate = useMemo(() => {
        const map = new Map<string, Post[]>();
        posts.forEach(post => {
            if (!post.scheduledFor) return;
            const key = format(new Date(post.scheduledFor), 'yyyy-MM-dd');
            if (!map.has(key)) map.set(key, []);
            map.get(key)?.push(post);
        });
        return map;
    }, [posts]);

    if (loading) {
        return <div className="calendar-loading">Loading calendar...</div>;
    }

    return (
        <div className="calendar-grid-wrapper">
            {/* Weekday headers */}
            <div className="calendar-weekdays">
                {WEEKDAYS.map(day => (
                    <div key={day} className="weekday-header">{day}</div>
                ))}
            </div>

            {/* Days grid */}
            <div className="calendar-days">
                {days.map(day => {
                    const dateKey = format(day, 'yyyy-MM-dd');
                    const dayPosts = postsByDate.get(dateKey) || [];

                    return (
                        <DayCell
                            key={dateKey}
                            date={day}
                            posts={dayPosts}
                            isCurrentMonth={isSameMonth(day, currentDate)}
                            isToday={isSameDay(day, new Date())}
                            onPostClick={onPostClick}
                            onDayClick={onDayClick}
                            onPostDrop={onPostDrop}
                            canCreatePosts={canCreatePosts}
                            weekday={format(day, 'EEEE')}
                        />
                    );
                })}
            </div>
        </div>
    );
}
