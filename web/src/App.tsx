// Main App Component with Routing
import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { LoginPage } from './components/auth/LoginPage';
import { ClientSelector } from './components/auth/ClientSelector';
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

    if (loading) {
        return (
            <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                minHeight: '100vh'
            }}>
                <h2>Loading...</h2>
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
        <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<DashboardPlaceholder />} />
            <Route path="/posts" element={<PostsPlaceholder />} />
            <Route path="/calendar" element={<CalendarPlaceholder />} />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
    );
}

// Temporary placeholders
function DashboardPlaceholder() {
    return (
        <div style={{ padding: '2rem' }}>
            <h1>Dashboard</h1>
            <p>Coming soon...</p>
        </div>
    );
}

function PostsPlaceholder() {
    return (
        <div style={{ padding: '2rem' }}>
            <h1>Posts</h1>
            <p>Coming soon...</p>
        </div>
    );
}

function CalendarPlaceholder() {
    return (
        <div style={{ padding: '2rem' }}>
            <h1>Calendar</h1>
            <p>Coming soon...</p>
        </div>
    );
}

export default function App() {
    console.log('App component rendering');
    return (
        <BrowserRouter>
            <AuthProvider>
                <AppRoutes />
            </AuthProvider>
        </BrowserRouter>
    );
}
