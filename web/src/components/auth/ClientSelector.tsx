// Client Selector Component
import { useEffect, useState } from 'react';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAuth } from '../../contexts/AuthContext';
import type { Client } from '../../types';
import './ClientSelector.css';

interface ClientSelectorProps {
    onClientSelected: (clientId: string) => void;
}

export function ClientSelector({ onClientSelected }: ClientSelectorProps) {
    const { user, signOut } = useAuth();
    const [clients, setClients] = useState<Client[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [hasPendingInvite, setHasPendingInvite] = useState(false);

    useEffect(() => {
        async function fetchClients() {
            if (!user) return;

            try {
                setLoading(true);
                setError(null);

                // Get all clients
                // Get clients where user is a member (using array-contains on memberIds)
                const clientsRef = collection(db, 'clients');
                const userClientsQuery = query(
                    clientsRef,
                    where('memberIds', 'array-contains', user.uid)
                );

                const clientsSnap = await getDocs(userClientsQuery);

                const userClients = clientsSnap.docs.map(doc => ({
                    id: doc.id,
                    ...doc.data()
                })) as Client[];

                setClients(userClients);

                if (userClients.length === 0 && user.email) {
                    const pendingInviteQuery = query(
                        collection(db, 'client_invites'),
                        where('email', '==', user.email.trim().toLowerCase())
                    );
                    const pendingSnap = await getDocs(pendingInviteQuery);
                    setHasPendingInvite(!pendingSnap.empty);
                } else {
                    setHasPendingInvite(false);
                }
            } catch (err) {
                console.error('Error fetching clients:', err);
                setError('Failed to load clients. Please try again.');
            } finally {
                setLoading(false);
            }
        }

        fetchClients();
    }, [user]);

    if (loading) {
        return (
            <div className="client-selector">
                <div className="client-selector-card">
                    <h2>Loading your workspaces...</h2>
                    <div className="spinner-large"></div>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="client-selector">
                <div className="client-selector-card">
                    <h2>Select Workspace</h2>
                    <div className="error-message">{error}</div>
                </div>
            </div>
        );
    }

    if (clients.length === 0) {
        return (
            <div className="client-selector">
                <div className="client-selector-card">
                    <h2>No Workspaces Found</h2>
                    {hasPendingInvite ? (
                        <p>Your invite is still being processed. Refresh this page in a few seconds.</p>
                    ) : (
                        <p>Contact your administrator to be added to a workspace.</p>
                    )}
                    <div style={{ display: 'flex', gap: 12, justifyContent: 'center', marginTop: 16 }}>
                        <button className="btn btn--secondary" onClick={() => window.location.reload()}>
                            Refresh
                        </button>
                        <button className="btn btn--secondary" onClick={() => signOut()}>
                            Sign out
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="client-selector">
            <div className="client-selector-card">
                <h2>Select Workspace</h2>
                <p className="subtitle">Choose which client workspace to access</p>

                <div className="clients-grid">
                    {clients.map((client) => (
                        <button
                            key={client.id}
                            onClick={() => onClientSelected(client.id)}
                            className="client-card"
                        >
                            <div className="client-name">{client.name}</div>
                            <div className="client-status">{client.status}</div>
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );
}
