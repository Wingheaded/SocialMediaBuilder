// Sidebar Component - Collapsible navigation with dark theme
import { useState, useEffect } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useWorkspace } from '../../contexts/WorkspaceContext';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { UserMenu } from './UserMenu';
import { CreatePostButton } from '../common/CreatePostButton';
import { canManageWorkspace, canProvisionWorkspaces, canWritePosts, getPlatformRole } from '../../permissions/acl';
import './Sidebar.css';

function DashboardIcon() {
    return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="3" width="7" height="7" rx="1" />
            <rect x="14" y="3" width="7" height="7" rx="1" />
            <rect x="3" y="14" width="7" height="7" rx="1" />
            <rect x="14" y="14" width="7" height="7" rx="1" />
        </svg>
    );
}

function PostsIcon() {
    return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 20h9" />
            <path d="M16.376 3.622a1 1 0 0 1 3.002 3.002L7.368 18.635a2 2 0 0 1-.855.506l-2.872.838a.5.5 0 0 1-.62-.62l.838-2.872a2 2 0 0 1 .506-.854z" />
        </svg>
    );
}

function CalendarIcon() {
    return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="4" width="18" height="18" rx="2" />
            <path d="M16 2v4" />
            <path d="M8 2v4" />
            <path d="M3 10h18" />
        </svg>
    );
}

function AIGeneratorIcon() {
    return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 4V2" />
            <path d="M15 16v-2" />
            <path d="M8 9h2" />
            <path d="M20 9h2" />
            <path d="M17.8 11.8 19 13" />
            <path d="M15 9h.01" />
            <path d="M17.8 6.2 19 5" />
            <path d="m3 21 9-9" />
            <path d="M12.2 6.2 11 5" />
        </svg>
    );
}

function SettingsIcon() {
    return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
            <circle cx="12" cy="12" r="3" />
        </svg>
    );
}

function BrandsIcon() {
    return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
            <line x1="7" y1="7" x2="7.01" y2="7" />
        </svg>
    );
}

function ImportIcon() {
    return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="7 10 12 15 17 10" />
            <line x1="12" y1="15" x2="12" y2="3" />
        </svg>
    );
}

function WorkspacesIcon() {
    return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="3" width="7" height="7" rx="1" />
            <rect x="14" y="3" width="7" height="7" rx="1" />
            <rect x="3" y="14" width="7" height="7" rx="1" />
            <path d="M17 14h4" />
            <path d="M19 12v4" />
        </svg>
    );
}

function CollapseIcon() {
    return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="3" width="18" height="18" rx="2" />
            <path d="M9 3v18" />
        </svg>
    );
}

function SunIcon() {
    return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2" /><path d="M12 20v2" />
            <path d="m4.93 4.93 1.41 1.41" /><path d="m17.66 17.66 1.41 1.41" />
            <path d="M2 12h2" /><path d="M20 12h2" />
            <path d="m6.34 17.66-1.41 1.41" /><path d="m19.07 4.93-1.41 1.41" />
        </svg>
    );
}

function MoonIcon() {
    return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
        </svg>
    );
}

interface SidebarProps {
    collapsed: boolean;
    onToggleCollapse: () => void;
}

const NAV_ITEMS = [
    { path: '/dashboard', label: 'Dashboard', icon: DashboardIcon, disabled: false },
    { path: '/posts', label: 'Posts', icon: PostsIcon, disabled: false },
    { path: '/calendar', label: 'Calendar', icon: CalendarIcon, disabled: false },
    { path: '/generate', label: 'AI Generator', icon: AIGeneratorIcon, disabled: false },
];

const SECONDARY_ITEMS = [
    { path: '/workspaces', label: 'Workspaces', icon: WorkspacesIcon, disabled: false, superAdminOnly: true },
    { path: '/settings', label: 'Settings', icon: SettingsIcon, disabled: false, adminOnly: true },
    { path: '/settings/brands', label: 'Brands', icon: BrandsIcon, disabled: false, adminOnly: true },
    { path: '/import', label: 'Import', icon: ImportIcon, disabled: false, adminOnly: true },
];

export function Sidebar({ collapsed, onToggleCollapse }: SidebarProps) {
    const { clientName, clientLogo, role } = useWorkspace();
    const { user } = useAuth();
    const { theme, toggleTheme } = useTheme();
    const [userMenuOpen, setUserMenuOpen] = useState(false);
    const [mobileOpen, setMobileOpen] = useState(false);
    const [workspaceLogoFailed, setWorkspaceLogoFailed] = useState(false);
    const location = useLocation();
    const platformRole = getPlatformRole(user?.email, user?.isSuperAdmin);
    const canAccessWorkspaceProvisioning = canProvisionWorkspaces(platformRole);

    useEffect(() => {
        setMobileOpen(false);
    }, [location.pathname]);

    useEffect(() => {
        setWorkspaceLogoFailed(false);
    }, [clientLogo]);

    const renderNavItem = (item: typeof NAV_ITEMS[0] & { adminOnly?: boolean; superAdminOnly?: boolean }) => {
        const Icon = item.icon;

        // Admin only check
        if (item.adminOnly && !canManageWorkspace(role)) {
            return null;
        }

        if (item.superAdminOnly && !canAccessWorkspaceProvisioning) {
            return null;
        }

        if (item.disabled) {
            return (
                <div key={item.path} className="nav-item nav-item--disabled" title={collapsed ? item.label : undefined}>
                    <span className="nav-icon"><Icon /></span>
                    {!collapsed && <span className="nav-label">{item.label}</span>}
                    {!collapsed && <span className="nav-badge">Soon</span>}
                </div>
            );
        }

        return (
            <NavLink
                key={item.path}
                to={item.path}
                end={item.path === '/settings'}
                className={({ isActive }) => `nav-item ${isActive ? 'nav-item--active' : ''}`}
                title={collapsed ? item.label : undefined}
            >
                <span className="nav-icon"><Icon /></span>
                {!collapsed && <span className="nav-label">{item.label}</span>}
            </NavLink>
        );
    };

    const sidebarContent = (
        <>
            <div className="sidebar-header">
                <div className="sidebar-logo">
                    <img src="/Logo.png" alt="Logo" className="logo-image" />
                    {!collapsed && <span className="logo-text">SMT</span>}
                </div>
                <button
                    className="collapse-toggle"
                    onClick={onToggleCollapse}
                    title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                    aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                >
                    <CollapseIcon />
                </button>
            </div>

            {!collapsed && (
                <div className="sidebar-workspace">
                    {clientLogo && !workspaceLogoFailed ? (
                        <img
                            src={clientLogo}
                            alt={clientName}
                            className="workspace-logo"
                            referrerPolicy="no-referrer"
                            onError={() => setWorkspaceLogoFailed(true)}
                        />
                    ) : (
                        <div className="workspace-dot" />
                    )}
                    <span className="workspace-name">{clientName || 'Workspace'}</span>
                </div>
            )}

            <nav className="sidebar-nav">
                <div className="nav-section">
                    {canWritePosts(role) && <CreatePostButton collapsed={collapsed} />}
                    {!collapsed && <span className="nav-section-title">Menu</span>}
                    {NAV_ITEMS.map(renderNavItem)}
                </div>

                <div className="nav-section">
                    {!collapsed && <span className="nav-section-title">Tools</span>}
                    {SECONDARY_ITEMS.map(renderNavItem)}
                </div>
            </nav>

            <div className="sidebar-footer">
                <button
                    className="theme-toggle"
                    onClick={toggleTheme}
                    title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                    aria-label="Toggle theme"
                >
                    {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
                    {!collapsed && <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>}
                </button>

                <div className="sidebar-user-wrapper">
                    <button
                        className="sidebar-user"
                        onClick={() => setUserMenuOpen(!userMenuOpen)}
                        title={user?.displayName || user?.email || 'User'}
                    >
                        {user?.photoURL ? (
                            <img src={user.photoURL} alt="" className="user-avatar" referrerPolicy="no-referrer" />
                        ) : (
                            <div className="user-avatar user-avatar--placeholder">
                                {(user?.displayName?.[0] || user?.email?.[0] || 'U').toUpperCase()}
                            </div>
                        )}
                        {!collapsed && (
                            <div className="user-info">
                                <span className="user-name">{user?.displayName || 'User'}</span>
                                <span className="user-email">{user?.email || ''}</span>
                            </div>
                        )}
                    </button>
                    {userMenuOpen && (
                        <UserMenu onClose={() => setUserMenuOpen(false)} collapsed={collapsed} />
                    )}
                </div>
            </div>
        </>
    );

    return (
        <>
            <button
                className="mobile-menu-trigger"
                onClick={() => setMobileOpen(true)}
                aria-label="Open menu"
            >
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="4" y1="6" x2="20" y2="6" />
                    <line x1="4" y1="12" x2="20" y2="12" />
                    <line x1="4" y1="18" x2="20" y2="18" />
                </svg>
            </button>

            {mobileOpen && (
                <div className="sidebar-overlay" onClick={() => setMobileOpen(false)} />
            )}

            <aside className={`sidebar ${collapsed ? 'sidebar--collapsed' : ''} ${mobileOpen ? 'sidebar--mobile-open' : ''}`}>
                {sidebarContent}
            </aside>
        </>
    );
}
