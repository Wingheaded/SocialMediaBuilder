import { format } from 'date-fns';

interface CalendarHeaderProps {
    currentDate: Date;
    onPrev: () => void;
    onNext: () => void;
    onToday: () => void;
}

export function CalendarHeader({ currentDate, onPrev, onNext, onToday }: CalendarHeaderProps) {
    return (
        <div className="calendar-header">
            <h1 className="calendar-title">
                {format(currentDate, 'MMMM yyyy')}
            </h1>

            <div className="calendar-controls">
                <button className="btn btn--outline btn--sm" onClick={onToday}>
                    Today
                </button>
                <div className="calendar-nav-group">
                    <button className="btn btn--icon btn--sm" onClick={onPrev} title="Previous month">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="m15 18-6-6 6-6" />
                        </svg>
                    </button>
                    <button className="btn btn--icon btn--sm" onClick={onNext} title="Next month">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="m9 18 6-6-6-6" />
                        </svg>
                    </button>
                </div>
            </div>
        </div>
    );
}
