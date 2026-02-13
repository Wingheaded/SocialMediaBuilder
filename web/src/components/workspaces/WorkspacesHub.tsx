import { useEffect, useMemo, useState } from 'react';
import { collection, onSnapshot, orderBy, query } from 'firebase/firestore';
import { useAuth } from '../../contexts/AuthContext';
import { useWorkspace } from '../../contexts/WorkspaceContext';
import { db } from '../../lib/firebase';
import { canProvisionWorkspaces, getPlatformRole } from '../../permissions/acl';
import { createWorkspace, deleteWorkspace } from '../../services/workspaces';
import { useToast } from '../common/Toast';
import { ConfirmDialog } from '../common/ConfirmDialog';
import type { Client } from '../../types';
import './WorkspacesHub.css';

const TIMEZONE_OPTIONS = [
    'UTC',
    'Europe/Lisbon',
    'Europe/London',
    'Europe/Madrid',
    'Europe/Paris',
    'Europe/Berlin',
    'Europe/Rome',
    'Europe/Amsterdam',
    'Europe/Zurich',
    'America/New_York',
    'America/Chicago',
    'America/Denver',
    'America/Los_Angeles',
    'America/Toronto',
    'America/Sao_Paulo',
    'America/Mexico_City',
    'Asia/Dubai',
    'Asia/Kolkata',
    'Asia/Singapore',
    'Asia/Tokyo',
    'Asia/Shanghai',
    'Australia/Sydney',
    'Africa/Johannesburg',
];

const DEFAULT_TIMEZONE = 'Europe/Lisbon';

function slugify(value: string): string {
    return value
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 48);
}

export function WorkspacesHub() {
    const { user } = useAuth();
    const { clientId: activeClientId, selectWorkspace, switchWorkspace } = useWorkspace();
    const { toast } = useToast();
    const platformRole = getPlatformRole(user?.email, user?.isSuperAdmin);
    const [workspaces, setWorkspaces] = useState<Client[]>([]);
    const [loading, setLoading] = useState(true);
    const [creating, setCreating] = useState(false);
    const [deletingWorkspaceId, setDeletingWorkspaceId] = useState<string | null>(null);
    const [workspaceToDelete, setWorkspaceToDelete] = useState<Client | null>(null);
    const [formError, setFormError] = useState('');
    const [fieldErrors, setFieldErrors] = useState<{
        name?: string;
        slug?: string;
        logo?: string;
        timezone?: string;
        ownerEmail?: string;
    }>({});
    const [form, setForm] = useState({
        name: '',
        slug: '',
        logo: '',
        timezone: DEFAULT_TIMEZONE,
        ownerEmail: '',
    });
    const [slugEdited, setSlugEdited] = useState(false);

    useEffect(() => {
        const q = query(collection(db, 'clients'), orderBy('name', 'asc'));
        const unsubscribe = onSnapshot(q, (snapshot) => {
            const rows = snapshot.docs.map((docSnap) => ({
                id: docSnap.id,
                ...docSnap.data(),
            })) as Client[];

            setWorkspaces(rows);
            setLoading(false);
        }, (error) => {
            console.error('Failed to load workspaces:', error);
            toast('Failed to load workspaces', 'error');
            setLoading(false);
        });

        return unsubscribe;
    }, [toast]);

    const workspaceRows = useMemo(() => {
        return workspaces.map((workspace) => ({
            ...workspace,
            memberIds: workspace.memberIds || [],
            isMember: Boolean(user?.uid && (workspace.memberIds || []).includes(user.uid)),
        }));
    }, [user?.uid, workspaces]);

    if (!canProvisionWorkspaces(platformRole)) {
        return <div className="workspaces-hub-denied">Access denied. Super admins only.</div>;
    }

    const handleCreateWorkspace = async (event: React.FormEvent) => {
        event.preventDefault();
        if (creating) return;

        setFormError('');
        setFieldErrors({});
        setCreating(true);
        try {
            const result = await createWorkspace({
                name: form.name,
                slug: form.slug,
                logo: form.logo || undefined,
                timezone: form.timezone || undefined,
                ownerEmail: form.ownerEmail || undefined,
            });

            toast('Workspace created successfully');
            setForm({ name: '', slug: '', logo: '', timezone: DEFAULT_TIMEZONE, ownerEmail: '' });
            setSlugEdited(false);
            setFieldErrors({});

            if (!form.ownerEmail || form.ownerEmail.trim().toLowerCase() === (user?.email || '').toLowerCase()) {
                selectWorkspace(result.workspaceId);
            }
        } catch (error) {
            console.error('Failed to create workspace:', error);
            const rawMessage = error instanceof Error ? error.message : 'Failed to create workspace';

            let friendlyMessage = rawMessage;
            const nextFieldErrors: typeof fieldErrors = {};
            if (rawMessage.toLowerCase().includes('owner user not found')) {
                friendlyMessage = 'Owner email is not a registered user yet. Leave owner email empty to create the workspace yourself, then invite that person from Team Settings.';
                nextFieldErrors.ownerEmail = 'Owner email is not a registered user.';
            } else if (rawMessage.toLowerCase().includes('slug') && rawMessage.toLowerCase().includes('already')) {
                friendlyMessage = 'This slug is already in use. Choose a different slug (for example add -2).';
                nextFieldErrors.slug = 'Slug is already in use.';
            } else if (rawMessage.toLowerCase().includes('workspace name')) {
                nextFieldErrors.name = 'Enter a valid workspace name.';
            } else if (rawMessage.toLowerCase().includes('workspace slug')) {
                nextFieldErrors.slug = 'Use lowercase letters, numbers, and hyphens only.';
            } else if (rawMessage.toLowerCase().includes('owner email is invalid')) {
                nextFieldErrors.ownerEmail = 'Enter a valid email address.';
            }

            setFieldErrors(nextFieldErrors);
            setFormError(friendlyMessage);
            toast(friendlyMessage, 'error');
        } finally {
            setCreating(false);
        }
    };

    const handleSelectWorkspace = (workspaceId: string) => {
        if (workspaceId === activeClientId) return;
        selectWorkspace(workspaceId);
    };

    const handleDeleteWorkspace = async (workspace: Client) => {
        setDeletingWorkspaceId(workspace.id);
        try {
            await deleteWorkspace({ workspaceId: workspace.id });
            toast(`Workspace "${workspace.name}" deleted`);
            if (workspace.id === activeClientId) {
                switchWorkspace();
            }
            setWorkspaceToDelete(null);
        } catch (error) {
            console.error('Failed to delete workspace:', error);
            toast(error instanceof Error ? error.message : 'Failed to delete workspace', 'error');
        } finally {
            setDeletingWorkspaceId(null);
        }
    };

    return (
        <div className="workspaces-hub">
            <h1>Workspaces</h1>
            <p>Create, review, and switch between client workspaces.</p>

            <form className="workspaces-create" onSubmit={handleCreateWorkspace}>
                <h2>Create workspace</h2>
                <p className="workspaces-help">Fill the fields below. Required fields are marked with *</p>

                <div className="workspaces-create-grid">
                    <div className="form-group">
                        <label className="form-label">Workspace name *</label>
                        <input
                            className={`form-input ${fieldErrors.name ? 'form-input--error' : ''}`}
                            placeholder="e.g. Sporting workspace"
                            value={form.name}
                            onChange={(event) => {
                                const nextName = event.target.value;
                                setFieldErrors((prev) => ({ ...prev, name: undefined }));
                                setForm((prev) => ({
                                    ...prev,
                                    name: nextName,
                                    slug: slugEdited ? prev.slug : slugify(nextName),
                                }));
                            }}
                            required
                        />
                        {fieldErrors.name && <span className="workspaces-field-error">{fieldErrors.name}</span>}
                    </div>

                    <div className="form-group">
                        <label className="form-label">Workspace slug *</label>
                        <input
                            className={`form-input ${fieldErrors.slug ? 'form-input--error' : ''}`}
                            placeholder="e.g. tracos-interiores"
                            value={form.slug}
                            onChange={(event) => {
                                setSlugEdited(true);
                                setFieldErrors((prev) => ({ ...prev, slug: undefined }));
                                setForm((prev) => ({ ...prev, slug: slugify(event.target.value) }));
                            }}
                            required
                        />
                        <span className="workspaces-field-hint">Use lowercase letters, numbers, and hyphens only.</span>
                        {fieldErrors.slug && <span className="workspaces-field-error">{fieldErrors.slug}</span>}
                    </div>

                    <div className="form-group">
                        <label className="form-label">Logo URL</label>
                        <input
                            className={`form-input ${fieldErrors.logo ? 'form-input--error' : ''}`}
                            placeholder="https://example.com/logo.png"
                            value={form.logo}
                            onChange={(event) => {
                                setFieldErrors((prev) => ({ ...prev, logo: undefined }));
                                setForm((prev) => ({ ...prev, logo: event.target.value }));
                            }}
                        />
                        {fieldErrors.logo && <span className="workspaces-field-error">{fieldErrors.logo}</span>}
                    </div>

                    <div className="form-group">
                        <label className="form-label">Timezone</label>
                        <select
                            className={`form-input ${fieldErrors.timezone ? 'form-input--error' : ''}`}
                            value={form.timezone}
                            onChange={(event) => {
                                setFieldErrors((prev) => ({ ...prev, timezone: undefined }));
                                setForm((prev) => ({ ...prev, timezone: event.target.value }));
                            }}
                        >
                            {TIMEZONE_OPTIONS.map((timezone) => (
                                <option key={timezone} value={timezone}>{timezone}</option>
                            ))}
                        </select>
                        {fieldErrors.timezone && <span className="workspaces-field-error">{fieldErrors.timezone}</span>}
                    </div>

                    <div className="form-group workspaces-owner-email">
                        <label className="form-label">Owner email</label>
                        <input
                            className={`form-input ${fieldErrors.ownerEmail ? 'form-input--error' : ''}`}
                            placeholder="owner@company.com"
                            value={form.ownerEmail}
                            onChange={(event) => {
                                setFieldErrors((prev) => ({ ...prev, ownerEmail: undefined }));
                                setForm((prev) => ({ ...prev, ownerEmail: event.target.value }));
                            }}
                        />
                        <span className="workspaces-field-hint">Optional. Must belong to an existing registered user.</span>
                        {fieldErrors.ownerEmail && <span className="workspaces-field-error">{fieldErrors.ownerEmail}</span>}
                    </div>
                </div>
                <p className="workspaces-help">Leave owner email empty to make yourself the workspace admin.</p>
                {formError && <p className="workspaces-error">{formError}</p>}
                <button type="submit" className="btn btn--primary" disabled={creating}>
                    {creating ? 'Creating...' : 'Create Workspace'}
                </button>
            </form>

            <section className="workspaces-list">
                <div className="workspaces-list-header">
                    <h2>All workspaces</h2>
                    <span>{workspaceRows.length}</span>
                </div>

                {loading ? (
                    <p className="workspaces-muted">Loading workspaces...</p>
                ) : workspaceRows.length === 0 ? (
                    <p className="workspaces-muted">No workspaces found yet.</p>
                ) : (
                    <div className="workspaces-grid">
                        {workspaceRows.map((workspace) => (
                            <div key={workspace.id} className={`workspace-card ${workspace.id === activeClientId ? 'workspace-card--active' : ''}`}>
                                <div className="workspace-card-head">
                                    <h3>{workspace.name}</h3>
                                    <span className={`workspace-status workspace-status--${workspace.status || 'active'}`}>
                                        {workspace.status || 'active'}
                                    </span>
                                </div>
                                <p className="workspace-meta">Slug: {workspace.slug || workspace.id}</p>
                                <p className="workspace-meta workspace-meta--id">Internal ID: {workspace.id}</p>
                                <p className="workspace-meta">Members: {(workspace.memberIds || []).length}</p>
                                <div className="workspace-actions">
                                    {workspace.id === activeClientId ? (
                                        <button type="button" className="btn btn--secondary workspace-open-btn" disabled>
                                            Current Workspace
                                        </button>
                                    ) : (
                                        <button
                                            type="button"
                                            className="btn btn--secondary workspace-open-btn"
                                            onClick={() => handleSelectWorkspace(workspace.id)}
                                            disabled={!workspace.isMember}
                                            title={!workspace.isMember ? 'You are not a member of this workspace' : 'Switch workspace'}
                                        >
                                            {workspace.isMember ? 'Open Workspace' : 'No Access'}
                                        </button>
                                    )}
                                    <button
                                        type="button"
                                        className="btn btn--danger workspace-delete-btn"
                                        onClick={() => setWorkspaceToDelete(workspace)}
                                        disabled={deletingWorkspaceId === workspace.id}
                                    >
                                        {deletingWorkspaceId === workspace.id ? 'Deleting...' : 'Delete'}
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </section>

            <ConfirmDialog
                open={Boolean(workspaceToDelete)}
                title="Delete Workspace"
                message={workspaceToDelete
                    ? `Delete workspace "${workspaceToDelete.name}" permanently? This will remove all posts, members, brands, settings, and invites.`
                    : ''}
                confirmLabel={deletingWorkspaceId ? 'Deleting...' : 'Delete'}
                cancelLabel="Cancel"
                variant="danger"
                onCancel={() => {
                    if (deletingWorkspaceId) return;
                    setWorkspaceToDelete(null);
                }}
                onConfirm={() => {
                    if (!workspaceToDelete || deletingWorkspaceId) return;
                    handleDeleteWorkspace(workspaceToDelete);
                }}
            />

        </div>
    );
}
