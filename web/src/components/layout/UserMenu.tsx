// User Menu Dropdown — Sign Out + Switch Workspace
import { useEffect, useRef } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useWorkspace } from '../../contexts/WorkspaceContext';
import './UserMenu.css';

interface UserMenuProps {
    onClose: () => void;
    collapsed: boolean;
}

function LogOutIcon() {
    return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
            <polyline points="16 17 21 12 16 7" />
            <line x1="21" y1="12" x2="9" y2="12" />
        </svg>
    );
}

function SwitchIcon() {
    return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M16 3h5v5" />
            <path d="M8 3H3v5" />
            <path d="M12 22v-8.3a4 4 0 0 0-1.172-2.872L3 3" />
            <path d="m15 9 6-6" />
        </svg>
    );
}

export function UserMenu({ onClose, collapsed }: UserMenuProps) {
    const { signOut } = useAuth();
    const { switchWorkspace } = useWorkspace();
    const menuRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        function handleClickOutside(e: MouseEvent) {
            if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
                onClose();
            }
        }
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [onClose]);

    const handleSignOut = async () => {
        onClose();
        await signOut();
    };

    const handleSwitchWorkspace = () => {
        onClose();
        switchWorkspace();
    };

    return (
        <div ref={menuRef} className={`user-menu ${collapsed ? 'user-menu--collapsed' : ''}`}>
            <button className="user-menu-item" onClick={handleSwitchWorkspace}>
                <SwitchIcon />
                <span>Switch Workspace</span>
            </button>
            <div className="user-menu-divider" />
            <button className="user-menu-item user-menu-item--danger" onClick={handleSignOut}>
                <LogOutIcon />
                <span>Sign Out</span>
            </button>
        </div>
    );
}
