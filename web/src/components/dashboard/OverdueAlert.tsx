import { useNavigate } from 'react-router-dom';
import './OverdueAlert.css';

interface OverdueAlertProps {
    count: number;
}

export function OverdueAlert({ count }: OverdueAlertProps) {
    const navigate = useNavigate();

    if (count === 0) return null;

    return (
        <div className="overdue-alert">
            <div className="overdue-content">
                <div className="overdue-icon-wrapper">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="12" cy="12" r="10"></circle>
                        <line x1="12" y1="8" x2="12" y2="12"></line>
                        <line x1="12" y1="16" x2="12.01" y2="16"></line>
                    </svg>
                </div>
                <div className="overdue-text">
                    <h3 className="overdue-title">Action Required</h3>
                    <p className="overdue-message">
                        You have <strong>{count} overdue {count === 1 ? 'post' : 'posts'}</strong> that missed their schedule.
                    </p>
                </div>
            </div>
            <button
                className="overdue-action-btn"
                onClick={() => navigate('/posts?status=overdue')}
            >
                View & Reschedule
            </button>
        </div>
    );
}