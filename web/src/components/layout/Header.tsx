// Header Component — Page title with context
import { useLocation } from 'react-router-dom';
import './Header.css';

const PAGE_TITLES: Record<string, string> = {
    '/dashboard': 'Dashboard',
    '/posts': 'Posts',
    '/calendar': 'Calendar',
    '/settings': 'Settings',
    '/settings/brands': 'Brands',
    '/import': 'Import',
    '/workspaces': 'Workspaces',
    '/generate': 'AI Generator',
};

export function Header() {
    const location = useLocation();
    const title = PAGE_TITLES[location.pathname] || 'Dashboard';

    return (
        <header className="app-header">
            <div className="header-content">
                <h1 className="header-title">{title}</h1>
            </div>
        </header>
    );
}
