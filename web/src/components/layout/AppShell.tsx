// AppShell — Main layout wrapper with Sidebar + Header + Content
import { useState, useEffect } from 'react';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import './AppShell.css';

const COLLAPSED_KEY = 'smt-sidebar-collapsed';

export function AppShell({ children }: { children: React.ReactNode }) {
    const [collapsed, setCollapsed] = useState(() => {
        return localStorage.getItem(COLLAPSED_KEY) === 'true';
    });

    useEffect(() => {
        localStorage.setItem(COLLAPSED_KEY, String(collapsed));
    }, [collapsed]);

    return (
        <div className={`app-shell ${collapsed ? 'app-shell--collapsed' : ''}`}>
            <Sidebar
                collapsed={collapsed}
                onToggleCollapse={() => setCollapsed(prev => !prev)}
            />
            <div className="app-main">
                <Header />
                <main className="app-content">
                    {children}
                </main>
            </div>
        </div>
    );
}
