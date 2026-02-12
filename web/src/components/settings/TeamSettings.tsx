import { useEffect, useMemo, useState } from 'react';
import { collection, onSnapshot, orderBy, query } from 'firebase/firestore';
import { useAuth } from '../../contexts/AuthContext';
import { useWorkspace } from '../../contexts/WorkspaceContext';
import { db } from '../../lib/firebase';
import { createInvite, revokeInvite } from '../../services/invites';
import { useToast } from '../common/Toast';
import type { ClientInvite, InviteRole, Member } from '../../types';
import './TeamSettings.css';

interface MemberRow {
    id: string;
    email: string;
    role: Member['role'];
    displayName?: string;
}

export function TeamSettings() {
    const { clientId, role } = useWorkspace();
    const { user } = useAuth();
    const { toast } = useToast();

    const [members, setMembers] = useState<MemberRow[]>([]);
    const [invites, setInvites] = useState<ClientInvite[]>([]);
    const [loadingMembers, setLoadingMembers] = useState(true);
    const [loadingInvites, setLoadingInvites] = useState(true);

    const [inviteEmail, setInviteEmail] = useState('');
    const [inviteRole, setInviteRole] = useState<InviteRole>('editor');
    const [submittingInvite, setSubmittingInvite] = useState(false);

    useEffect(() => {
        if (!clientId) return;

        const membersQuery = query(
            collection(db, 'clients', clientId, 'members'),
            orderBy('joinedAt', 'desc')
        );

        const invitesQuery = query(
            collection(db, 'clients', clientId, 'invites'),
            orderBy('createdAt', 'desc')
        );

        const unsubMembers = onSnapshot(membersQuery, (snap) => {
            const rows = snap.docs.map((memberDoc) => {
                const data = memberDoc.data();
                return {
                    id: memberDoc.id,
                    email: data.email || data.userId || memberDoc.id,
                    displayName: data.displayName || undefined,
                    role: data.role || 'viewer',
                } as MemberRow;
            });

            setMembers(rows);
            setLoadingMembers(false);
        }, (error) => {
            console.error('Failed to load members:', error);
            setLoadingMembers(false);
        });

        const unsubInvites = onSnapshot(invitesQuery, (snap) => {
            const rows = snap.docs.map((inviteDoc) => ({
                id: inviteDoc.id,
                ...inviteDoc.data(),
                createdAt: inviteDoc.data().createdAt?.toDate?.() || undefined,
            })) as ClientInvite[];

            setInvites(rows);
            setLoadingInvites(false);
        }, (error) => {
            console.error('Failed to load invites:', error);
            setLoadingInvites(false);
        });

        return () => {
            unsubMembers();
            unsubInvites();
        };
    }, [clientId]);

    const canManageInvites = role === 'admin';

    const pendingInviteEmails = useMemo(
        () => new Set(invites.map((invite) => invite.email)),
        [invites]
    );

    const handleInvite = async (event: React.FormEvent) => {
        event.preventDefault();
        if (!clientId || !user?.uid || !canManageInvites) return;

        const normalizedEmail = inviteEmail.trim().toLowerCase();
        const isValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail);
        if (!isValid) {
            toast('Please enter a valid email address', 'error');
            return;
        }

        if (pendingInviteEmails.has(normalizedEmail)) {
            toast('This email already has a pending invite', 'error');
            return;
        }

        setSubmittingInvite(true);
        try {
            await createInvite(clientId, normalizedEmail, inviteRole, user.uid);
            toast(`Invite sent to ${normalizedEmail}`);
            setInviteEmail('');
            setInviteRole('editor');
        } catch (error) {
            console.error('Failed to create invite:', error);
            toast('Failed to send invite', 'error');
        } finally {
            setSubmittingInvite(false);
        }
    };

    const handleRevoke = async (inviteId: string) => {
        if (!clientId || !canManageInvites) return;
        try {
            await revokeInvite(clientId, inviteId);
            toast('Invite revoked');
        } catch (error) {
            console.error('Failed to revoke invite:', error);
            toast('Failed to revoke invite', 'error');
        }
    };

    return (
        <div className="settings-card">
            <h2>Team</h2>

            <div className="team-grid">
                <section className="team-section">
                    <h3>Members</h3>
                    {loadingMembers ? (
                        <p className="team-muted">Loading members...</p>
                    ) : members.length === 0 ? (
                        <p className="team-muted">No members found.</p>
                    ) : (
                        <div className="team-list">
                            {members.map((member) => (
                                <div key={member.id} className="team-row">
                                    <div>
                                        <div className="team-member-name">{member.displayName || member.email}</div>
                                        {member.displayName && <div className="team-member-email">{member.email}</div>}
                                    </div>
                                    <span className={`team-role team-role--${member.role}`}>{member.role}</span>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                <section className="team-section">
                    <h3>Invite Member</h3>
                    {!canManageInvites && (
                        <p className="team-muted">Only admins can invite or revoke members.</p>
                    )}
                    <form className="team-invite-form" onSubmit={handleInvite}>
                        <input
                            type="email"
                            value={inviteEmail}
                            onChange={(event) => setInviteEmail(event.target.value)}
                            placeholder="member@company.com"
                            className="form-input"
                            disabled={!canManageInvites || submittingInvite}
                            required
                        />
                        <select
                            className="form-select"
                            value={inviteRole}
                            onChange={(event) => setInviteRole(event.target.value as InviteRole)}
                            disabled={!canManageInvites || submittingInvite}
                        >
                            <option value="editor">Editor</option>
                            <option value="viewer">Viewer</option>
                        </select>
                        <button type="submit" className="btn btn--primary" disabled={!canManageInvites || submittingInvite}>
                            {submittingInvite ? 'Sending...' : 'Send Invite'}
                        </button>
                    </form>

                    <h3 className="team-subtitle">Pending Invites</h3>
                    {loadingInvites ? (
                        <p className="team-muted">Loading invites...</p>
                    ) : invites.length === 0 ? (
                        <p className="team-muted">No pending invites.</p>
                    ) : (
                        <div className="team-list">
                            {invites.map((invite) => (
                                <div key={invite.id} className="team-row">
                                    <div>
                                        <div className="team-member-name">{invite.email}</div>
                                        <div className="team-member-email">Role: {invite.role}</div>
                                    </div>
                                    <button
                                        type="button"
                                        className="btn btn--secondary team-action-btn"
                                        onClick={() => handleRevoke(invite.id)}
                                        disabled={!canManageInvites}
                                    >
                                        Revoke
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            </div>
        </div>
    );
}
