// Client Selector Component
import { useEffect, useState } from 'react';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth } from '../contexts/AuthContext';
import type { Client } from '../types';
import './ClientSelector.css';

interface ClientSelectorProps {
    onClientSelected: (clientId: string) => void;
}

export function ClientSelector({ onClientSelected }: ClientSelectorProps) {
    const { user } = useAuth();
    const [clients, setClients] = useState<Client[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        async function fetchClients() {
            if (!user) return;

            try {
                setLoading(true);
                setError(null);

                // Get all clients
                const clientsRef = collection(db, 'clients');
                const clientsSnap = await getDocs(clientsRef);

                // Filter clients where user is a member
                const userClients: Client[] = [];
                for (const clientDoc of clientsSnap.docs) {
                    const membersRef = collection(db, `clients/${clientDoc.id}/members`);
                    const memberQuery = query(membersRef, where('__name__', '==', user.uid));
                    const memberSnap = await getDocs(memberQuery);

                    if (!memberSnap.empty) {
                        userClients.push({
                            id: clientDoc.id,
                            ...clientDoc.data()
                        } as Client);
                    }
                }

                setClients(userClients);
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
                    <p>Contact your administrator to be added to a workspace.</p>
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
