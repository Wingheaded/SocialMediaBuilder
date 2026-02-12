// Drawer — reusable slide-in panel from right
import { useEffect, useRef } from 'react';
import './Drawer.css';

interface DrawerProps {
    open: boolean;
    onClose: () => void;
    title: string;
    children: React.ReactNode;
    width?: string;
}

export function Drawer({ open, onClose, title, children, width = '520px' }: DrawerProps) {
    const drawerRef = useRef<HTMLDivElement>(null);

    // Close on Escape
    useEffect(() => {
        if (!open) return;
        const handleKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };
        document.addEventListener('keydown', handleKey);
        return () => document.removeEventListener('keydown', handleKey);
    }, [open, onClose]);

    // Prevent body scroll when open
    useEffect(() => {
        document.body.style.overflow = open ? 'hidden' : '';
        return () => { document.body.style.overflow = ''; };
    }, [open]);

    return (
        <>
            {open && <div className="drawer-overlay" onClick={onClose} />}
            <div
                ref={drawerRef}
                className={`drawer ${open ? 'drawer--open' : ''}`}
                style={{ '--drawer-width': width } as React.CSSProperties}
                role="dialog"
                aria-modal="true"
            >
                <div className="drawer-header">
                    <h2 className="drawer-title">{title}</h2>
                    <button className="drawer-close" onClick={onClose} aria-label="Close">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M18 6 6 18" /><path d="m6 6 12 12" />
                        </svg>
                    </button>
                </div>
                <div className="drawer-body">
                    {children}
                </div>
            </div>
        </>
    );
}
