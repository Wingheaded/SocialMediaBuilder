// Client Selector Component
import { useEffect, useState } from 'react';
import { collection, doc, getDoc, getDocs, query, where } from 'firebase/firestore';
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
    const [pendingWorkspaceNames, setPendingWorkspaceNames] = useState<string[]>([]);
    const [hasExpiredInvite, setHasExpiredInvite] = useState(false);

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

                    const activeInvites = pendingSnap.docs.filter((inviteDoc) => {
                        const expiresAt = inviteDoc.data().expiresAt?.toDate?.() as Date | undefined;
                        if (!expiresAt) return true;
                        return expiresAt.getTime() > Date.now();
                    });

                    setHasPendingInvite(activeInvites.length > 0);
                    setHasExpiredInvite(pendingSnap.docs.length > 0 && activeInvites.length === 0);

                    if (activeInvites.length > 0) {
                        const clientIds = Array.from(new Set(
                            activeInvites
                                .map((inviteDoc) => inviteDoc.data().clientId)
                                .filter((value): value is string => typeof value === 'string' && value.trim().length > 0)
                        ));

                        const clientDocs = await Promise.all(
                            clientIds.map((clientId) => getDoc(doc(db, 'clients', clientId)))
                        );

                        const names = clientDocs
                            .filter((clientDoc) => clientDoc.exists())
                            .map((clientDoc) => clientDoc.data().name as string)
                            .filter(Boolean)
                            .sort((a, b) => a.localeCompare(b));

                        setPendingWorkspaceNames(names);
                    } else {
                        setPendingWorkspaceNames([]);
                    }
                } else {
                    setHasPendingInvite(false);
                    setHasExpiredInvite(false);
                    setPendingWorkspaceNames([]);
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
                        <>
                            <p>Your invite is still being processed. Refresh this page in a few seconds.</p>
                            {pendingWorkspaceNames.length > 0 && (
                                <div className="pending-invite-box">
                                    <p className="pending-invite-title">Pending workspace invites</p>
                                    <ul>
                                        {pendingWorkspaceNames.map((workspaceName) => (
                                            <li key={workspaceName}>{workspaceName}</li>
                                        ))}
                                    </ul>
                                </div>
                            )}
                        </>
                    ) : hasExpiredInvite ? (
                        <p>Your invite has expired. Ask an admin to resend your invite.</p>
                    ) : (
                        <p>No active invite was found for your email. Your previous invite may be revoked or expired. Ask an admin to resend it.</p>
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
