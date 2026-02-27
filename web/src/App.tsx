// Main App Component with Routing
import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { WorkspaceProvider } from './contexts/WorkspaceContext';
import { useWorkspace } from './contexts/WorkspaceContext';
import { LoginPage } from './components/auth/LoginPage';
import { ClientSelector } from './components/auth/ClientSelector';
import { AppShell } from './components/layout/AppShell';
import { PostsListView } from './components/posts/PostsListView';
import { CalendarView } from './components/calendar/CalendarView';
import { BrandsList } from './components/settings/BrandsList';
import { SettingsView } from './components/settings/SettingsView';
import { CsvImport } from './components/import/CsvImport';
import GeneratorView from './components/ai-generator/GeneratorView';
import { PostDrawerProvider } from './contexts/PostDrawerContext';
import { GlobalPostDrawer } from './components/posts/GlobalPostDrawer';
import { ToastProvider } from './components/common/Toast';
import { DashboardView } from './components/dashboard/DashboardView';
import { WorkspacesHub } from './components/workspaces/WorkspacesHub';
import { acceptPendingInvitesForUser } from './services/invites';
import { db } from './lib/firebase';
import { canManageWorkspace, canProvisionWorkspaces, getPlatformRole } from './permissions/acl';
import './styles/global.css';

function WorkspaceRoutes() {
    const { role, loading } = useWorkspace();
    const { user } = useAuth();

    if (loading) {
        return (
            <div className="loading-screen">
                <div className="loading-spinner" />
            </div>
        );
    }

    const isAdmin = canManageWorkspace(role);
    const platformRole = getPlatformRole(user?.email, user?.isSuperAdmin);
    const isSuperAdmin = canProvisionWorkspaces(platformRole);

    return (
        <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<DashboardView />} />
            <Route path="/posts" element={<PostsListView />} />
            <Route path="calendar" element={<CalendarView />} />
            <Route path="generate" element={<GeneratorView />} />
            <Route path="settings" element={isAdmin ? <SettingsView /> : <Navigate to="/dashboard" replace />} />
            <Route path="settings/brands" element={isAdmin ? <BrandsList /> : <Navigate to="/dashboard" replace />} />
            <Route path="import" element={isAdmin ? <CsvImport /> : <Navigate to="/dashboard" replace />} />
            <Route path="workspaces" element={isSuperAdmin ? <WorkspacesHub /> : <Navigate to="/dashboard" replace />} />
            <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
    );
}

function AppRoutes() {
    const { user, loading } = useAuth();
    const [selectedClient, setSelectedClient] = useState<string | null>(null);
    const [syncingInvites, setSyncingInvites] = useState(false);
    const [resolvingWorkspace, setResolvingWorkspace] = useState(true);

    const selectedClientKey = user ? `selectedClient:${user.uid}` : null;

    // Restore selected client from localStorage
    useEffect(() => {
        if (!selectedClientKey) {
            setSelectedClient(null);
            setResolvingWorkspace(false);
            return;
        }

        setResolvingWorkspace(true);
        const saved = localStorage.getItem(selectedClientKey);
        if (saved) {
            setSelectedClient(saved);
        } else {
            setSelectedClient(null);
        }
    }, [selectedClientKey]);

    useEffect(() => {
        async function resolveWorkspaceSelection() {
            if (!user || syncingInvites) return;

            const clientsQuery = query(
                collection(db, 'clients'),
                where('memberIds', 'array-contains', user.uid)
            );

            const clientsSnap = await getDocs(clientsQuery);
            const clientIds = clientsSnap.docs.map((docSnap) => docSnap.id);
            const clientIdSet = new Set(clientIds);

            if (selectedClient && !clientIdSet.has(selectedClient)) {
                setSelectedClient(null);
                if (selectedClientKey) localStorage.removeItem(selectedClientKey);
                if (clientIds.length === 1) {
                    const singleClientId = clientIds[0];
                    setSelectedClient(singleClientId);
                    if (selectedClientKey) localStorage.setItem(selectedClientKey, singleClientId);
                }
                return;
            }

            if (!selectedClient && clientIds.length === 1) {
                const singleClientId = clientIds[0];
                setSelectedClient(singleClientId);
                if (selectedClientKey) localStorage.setItem(selectedClientKey, singleClientId);
            }
        }

        setResolvingWorkspace(true);
        resolveWorkspaceSelection()
            .catch((error) => {
                console.error('Failed to resolve workspace selection:', error);
            })
            .finally(() => {
                setResolvingWorkspace(false);
            });
    }, [user?.uid, selectedClient, selectedClientKey, syncingInvites]);

    const handleClientSelected = (clientId: string) => {
        setSelectedClient(clientId);
        if (selectedClientKey) {
            localStorage.setItem(selectedClientKey, clientId);
        }
    };

    const handleSwitchWorkspace = () => {
        setSelectedClient(null);
        if (selectedClientKey) {
            localStorage.removeItem(selectedClientKey);
        }
    };

    useEffect(() => {
        let cancelled = false;

        async function acceptInvites() {
            if (!user) return;

            setSyncingInvites(true);
            try {
                await acceptPendingInvitesForUser(user);
            } catch (error) {
                console.error('Failed to accept pending invites:', error);
            } finally {
                if (!cancelled) {
                    setSyncingInvites(false);
                }
            }
        }

        acceptInvites();

        return () => {
            cancelled = true;
        };
    }, [user?.uid, user?.email, user?.displayName]);

    if (loading || syncingInvites || (!!user && resolvingWorkspace)) {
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
        <WorkspaceProvider clientId={selectedClient} onSwitchWorkspace={handleSwitchWorkspace} onSelectWorkspace={handleClientSelected}>
            <PostDrawerProvider>
                <AppShell>
                    <WorkspaceRoutes />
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
