// Main App Component with Routing
import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { WorkspaceProvider } from './contexts/WorkspaceContext';
import { LoginPage } from './components/auth/LoginPage';
import { ClientSelector } from './components/auth/ClientSelector';
import { AppShell } from './components/layout/AppShell';
import { PostsListView } from './components/posts/PostsListView';
import { CalendarView } from './components/calendar/CalendarView';
import { BrandsList } from './components/settings/BrandsList';
import { SettingsView } from './components/settings/SettingsView';
import { CsvImport } from './components/import/CsvImport';
import { PostDrawerProvider } from './contexts/PostDrawerContext';
import { GlobalPostDrawer } from './components/posts/GlobalPostDrawer';
import { ToastProvider } from './components/common/Toast';
import { DashboardView } from './components/dashboard/DashboardView';
import './styles/global.css';

function AppRoutes() {
    const { user, loading } = useAuth();
    const [selectedClient, setSelectedClient] = useState<string | null>(null);

    // Restore selected client from localStorage
    useEffect(() => {
        const saved = localStorage.getItem('selectedClient');
        if (saved) setSelectedClient(saved);
    }, []);

    const handleClientSelected = (clientId: string) => {
        setSelectedClient(clientId);
        localStorage.setItem('selectedClient', clientId);
    };

    const handleSwitchWorkspace = () => {
        setSelectedClient(null);
        localStorage.removeItem('selectedClient');
    };

    if (loading) {
        return (
            <div className="loading-screen">
                <div className="loading-spinner" />
            </div>
        );
    }

    if (!user) {
        return <LoginPage />;
    }

    if (!selectedClient) {
        return <ClientSelector onClientSelected={handleClientSelected} />;
    }

    return (
        <WorkspaceProvider clientId={selectedClient} onSwitchWorkspace={handleSwitchWorkspace}>
            <PostDrawerProvider>
                <AppShell>
                    <Routes>
                        <Route path="/" element={<Navigate to="/dashboard" replace />} />
                        <Route path="/dashboard" element={<DashboardView />} />
                        <Route path="/posts" element={<PostsListView />} />
                        <Route path="calendar" element={<CalendarView />} />
                        <Route path="settings" element={<SettingsView />} />
                        <Route path="settings/brands" element={<BrandsList />} />
                        <Route path="import" element={<CsvImport />} />
                        <Route path="*" element={<Navigate to="/" replace />} />
                    </Routes>
                    <GlobalPostDrawer />
                </AppShell>
            </PostDrawerProvider>
        </WorkspaceProvider>
    );
}

export default function App() {
    return (
        <BrowserRouter>
            <ToastProvider>
                <ThemeProvider>
                    <AuthProvider>
                        <AppRoutes />
                    </AuthProvider>
                </ThemeProvider>
            </ToastProvider>
        </BrowserRouter>
    );
}
