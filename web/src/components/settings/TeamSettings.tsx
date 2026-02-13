import { useEffect, useMemo, useState } from 'react';
import { collection, onSnapshot, orderBy, query } from 'firebase/firestore';
import { useAuth } from '../../contexts/AuthContext';
import { useWorkspace } from '../../contexts/WorkspaceContext';
import { db } from '../../lib/firebase';
import { createInvite, revokeInvite } from '../../services/invites';
import { removeMember, updateMemberRole } from '../../services/members';
import { canManageWorkspace } from '../../permissions/acl';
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
    const { clientId, clientName, role } = useWorkspace();
    const { user } = useAuth();
    const { toast } = useToast();

    const [members, setMembers] = useState<MemberRow[]>([]);
    const [invites, setInvites] = useState<ClientInvite[]>([]);
    const [loadingMembers, setLoadingMembers] = useState(true);
    const [loadingInvites, setLoadingInvites] = useState(true);

    const [inviteEmail, setInviteEmail] = useState('');
    const [inviteRole, setInviteRole] = useState<InviteRole>('editor');
    const [submittingInvite, setSubmittingInvite] = useState(false);
    const [resendingInviteId, setResendingInviteId] = useState<string | null>(null);
    const [updatingMemberId, setUpdatingMemberId] = useState<string | null>(null);
    const [removingMemberId, setRemovingMemberId] = useState<string | null>(null);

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
                expiresAt: inviteDoc.data().expiresAt?.toDate?.() || undefined,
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

    const canManageInvites = canManageWorkspace(role);

    const adminCount = useMemo(
        () => members.filter((member) => member.role === 'admin').length,
        [members]
    );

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
            await createInvite(clientId, normalizedEmail, inviteRole, user.uid, clientName);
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

    const handleResend = async (invite: ClientInvite) => {
        if (!clientId || !user?.uid || !canManageInvites) return;

        setResendingInviteId(invite.id);
        try {
            await createInvite(clientId, invite.email, invite.role, user.uid, clientName);
            toast(`Invite resent to ${invite.email}`);
        } catch (error) {
            console.error('Failed to resend invite:', error);
            toast('Failed to resend invite', 'error');
        } finally {
            setResendingInviteId(null);
        }
    };

    const formatExpiry = (value?: Date) => {
        if (!value) return 'No expiry';
        return value.toLocaleDateString('pt-PT');
    };

    const isExpired = (value?: Date) => {
        if (!value) return false;
        return value.getTime() <= Date.now();
    };

    const handleMemberRoleChange = async (member: MemberRow, nextRole: Member['role']) => {
        if (!clientId || !canManageInvites) return;
        if (member.role === nextRole) return;
        if (member.id === user?.uid) {
            toast('You cannot change your own role here', 'error');
            return;
        }
        if (member.role === 'admin' && adminCount === 1 && nextRole !== 'admin') {
            toast('Workspace must keep at least one admin', 'error');
            return;
        }

        setUpdatingMemberId(member.id);
        try {
            await updateMemberRole(clientId, member.id, nextRole);
            toast(`Updated ${member.email} to ${nextRole}`);
        } catch (error) {
            console.error('Failed to update member role:', error);
            toast('Failed to update member role', 'error');
        } finally {
            setUpdatingMemberId(null);
        }
    };

    const handleRemoveMember = async (member: MemberRow) => {
        if (!clientId || !canManageInvites) return;
        if (member.id === user?.uid) {
            toast('You cannot remove yourself from this screen', 'error');
            return;
        }
        if (member.role === 'admin' && adminCount === 1) {
            toast('Workspace must keep at least one admin', 'error');
            return;
        }

        const confirmed = window.confirm(`Remove ${member.email} from this workspace?`);
        if (!confirmed) return;

        setRemovingMemberId(member.id);
        try {
            await removeMember(clientId, member.id);
            toast(`Removed ${member.email}`);
        } catch (error) {
            console.error('Failed to remove member:', error);
            toast('Failed to remove member', 'error');
        } finally {
            setRemovingMemberId(null);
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
                                    <div className="team-member-actions">
                                        <select
                                            className="form-select team-role-select"
                                            value={member.role}
                                            onChange={(event) => handleMemberRoleChange(member, event.target.value as Member['role'])}
                                            disabled={
                                                !canManageInvites
                                                || member.id === user?.uid
                                                || (member.role === 'admin' && adminCount === 1)
                                                || updatingMemberId === member.id
                                                || removingMemberId === member.id
                                            }
                                        >
                                            <option value="admin">Admin</option>
                                            <option value="editor">Editor</option>
                                            <option value="viewer">Viewer</option>
                                        </select>
                                        <button
                                            type="button"
                                            className="btn btn--secondary team-remove-btn"
                                            onClick={() => handleRemoveMember(member)}
                                            disabled={
                                                !canManageInvites
                                                || member.id === user?.uid
                                                || (member.role === 'admin' && adminCount === 1)
                                                || removingMemberId === member.id
                                                || updatingMemberId === member.id
                                            }
                                        >
                                            {removingMemberId === member.id ? 'Removing...' : 'Remove'}
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                <section className="team-section">
                    <h3>Invite Member</h3>
                    <p className="team-muted">Invites from workspace: <strong>{clientName || 'Workspace'}</strong></p>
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
                                        <div className="team-member-email">
                                            Role: {invite.role} · Expires: {formatExpiry(invite.expiresAt)}
                                            {isExpired(invite.expiresAt) ? ' (expired)' : ''}
                                        </div>
                                    </div>
                                    <div className="team-member-actions">
                                        <button
                                            type="button"
                                            className="btn btn--secondary team-action-btn"
                                            onClick={() => handleResend(invite)}
                                            disabled={!canManageInvites || resendingInviteId === invite.id}
                                        >
                                            {resendingInviteId === invite.id ? 'Resending...' : 'Resend'}
                                        </button>
                                        <button
                                            type="button"
                                            className="btn btn--secondary team-action-btn"
                                            onClick={() => handleRevoke(invite.id)}
                                            disabled={!canManageInvites || resendingInviteId === invite.id}
                                        >
                                            Revoke
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            </div>
        </div>
    );
}
