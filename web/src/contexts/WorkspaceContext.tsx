// Workspace Context — provides active client and user role to all views
import { createContext, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth } from './AuthContext';
import type { Member } from '../types';
import { toEmbeddableImageUrl } from '../utils/imageUrl';

interface WorkspaceContextType {
    clientId: string;
    clientName: string;
    clientLogo?: string;
    role: Member['role'];
    loading: boolean;
    switchWorkspace: () => void;
    selectWorkspace: (clientId: string) => void;
}

const WorkspaceContext = createContext<WorkspaceContextType | null>(null);

interface WorkspaceProviderProps {
    clientId: string;
    onSwitchWorkspace: () => void;
    onSelectWorkspace: (clientId: string) => void;
    children: ReactNode;
}

export function WorkspaceProvider({ clientId, onSwitchWorkspace, onSelectWorkspace, children }: WorkspaceProviderProps) {
    const { user } = useAuth();
    const [clientName, setClientName] = useState('');
    const [clientLogo, setClientLogo] = useState<string | undefined>(undefined);
    const [role, setRole] = useState<Member['role']>('viewer');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function fetchWorkspaceData() {
            if (!user || !clientId) return;

            try {
                setLoading(true);

                // Fetch client name
                const clientDoc = await getDoc(doc(db, 'clients', clientId));
                if (clientDoc.exists()) {
                    setClientName(clientDoc.data().name || 'Workspace');
                    setClientLogo(toEmbeddableImageUrl(clientDoc.data().logo));
                }

                // Fetch user role
                const memberDoc = await getDoc(doc(db, 'clients', clientId, 'members', user.uid));
                if (memberDoc.exists()) {
                    setRole(memberDoc.data().role || 'viewer');
                }
            } catch (err) {
                console.error('Error fetching workspace data:', err);
            } finally {
                setLoading(false);
            }
        }

        fetchWorkspaceData();
    }, [user, clientId]);

    return (
        <WorkspaceContext.Provider value={{
            clientId,
            clientName,
            clientLogo,
                role,
                loading,
                switchWorkspace: onSwitchWorkspace,
                selectWorkspace: onSelectWorkspace,
        }}>
            {children}
        </WorkspaceContext.Provider>
    );
}

export function useWorkspace() {
    const context = useContext(WorkspaceContext);
    if (!context) {
        throw new Error('useWorkspace must be used within WorkspaceProvider');
    }
    return context;
}
