// SettingsView — Workspace settings
import { useState, useEffect } from 'react';
import { useWorkspace } from '../../contexts/WorkspaceContext';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useToast } from '../common/Toast';
import { toEmbeddableImageUrl } from '../../utils/imageUrl';
import { TeamSettings } from './TeamSettings';
import { canManageWorkspace } from '../../permissions/acl';
import type { NotificationPreferenceKey, WorkspaceNotificationPreferences } from '../../types';
import './SettingsView.css';

const NOTIFICATION_OPTIONS: Array<{ key: NotificationPreferenceKey; label: string; description: string }> = [
    { key: 'postChangeNotesCreate', label: 'New post with change notes', description: 'Email admins/editors when a new post is created with change notes.' },
    { key: 'postChangeNotesUpdate', label: 'Updated change notes', description: 'Email admins/editors when change notes are edited.' },
    { key: 'postPendingApproval', label: 'Pending approval', description: 'Email when a post is submitted for approval.' },
    { key: 'postApproved', label: 'Approved', description: 'Email when a post is approved.' },
    { key: 'postRejected', label: 'Rejected', description: 'Email when a post is rejected.' },
    { key: 'postPosted', label: 'Posted', description: 'Email when a post status moves to posted.' },
    { key: 'postError', label: 'Error status', description: 'Email when a post is marked with error status.' },
];

const DEFAULT_NOTIFICATION_PREFERENCES: Record<NotificationPreferenceKey, boolean> = {
    postChangeNotesCreate: true,
    postChangeNotesUpdate: true,
    postPendingApproval: true,
    postApproved: true,
    postRejected: true,
    postPosted: true,
    postError: true,
};

function normalizeNotificationPreferences(input?: WorkspaceNotificationPreferences): Record<NotificationPreferenceKey, boolean> {
    return {
        postChangeNotesCreate: input?.postChangeNotesCreate ?? DEFAULT_NOTIFICATION_PREFERENCES.postChangeNotesCreate,
        postChangeNotesUpdate: input?.postChangeNotesUpdate ?? DEFAULT_NOTIFICATION_PREFERENCES.postChangeNotesUpdate,
        postPendingApproval: input?.postPendingApproval ?? DEFAULT_NOTIFICATION_PREFERENCES.postPendingApproval,
        postApproved: input?.postApproved ?? DEFAULT_NOTIFICATION_PREFERENCES.postApproved,
        postRejected: input?.postRejected ?? DEFAULT_NOTIFICATION_PREFERENCES.postRejected,
        postPosted: input?.postPosted ?? DEFAULT_NOTIFICATION_PREFERENCES.postPosted,
        postError: input?.postError ?? DEFAULT_NOTIFICATION_PREFERENCES.postError,
    };
}

export function SettingsView() {
    const { clientId, clientName, clientLogo, role } = useWorkspace();
    const { toast } = useToast();
    const canEditWorkspace = canManageWorkspace(role);
    const [name, setName] = useState(clientName);
    const [logo, setLogo] = useState(clientLogo || '');
    const [saving, setSaving] = useState(false);
    const [notificationPreferences, setNotificationPreferences] = useState<WorkspaceNotificationPreferences>(DEFAULT_NOTIFICATION_PREFERENCES);
    const [notificationsSaving, setNotificationsSaving] = useState(false);

    useEffect(() => {
        setName(clientName);
        setLogo(clientLogo || '');
    }, [clientName, clientLogo]);

    useEffect(() => {
        if (!clientId) return;

        getDoc(doc(db, 'clients', clientId))
            .then((clientSnap) => {
                if (!clientSnap.exists()) return;
                const prefs = clientSnap.data().notificationPreferences as WorkspaceNotificationPreferences | undefined;
                setNotificationPreferences(normalizeNotificationPreferences(prefs));
            })
            .catch((error) => {
                console.error('Failed to load notification preferences:', error);
            });
    }, [clientId]);

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!clientId) return;
        if (!canEditWorkspace) {
            toast('Only admins can update workspace settings', 'error');
            return;
        }

        setSaving(true);
        try {
            await updateDoc(doc(db, 'clients', clientId), {
                name: name.trim(),
                logo: toEmbeddableImageUrl(logo) || null
            });
            toast('Workspace updated successfully');
            // Force reload or wait for real-time update? 
            // WorkspaceContext uses fetch on mount, so it might not update immediately if it's not real-time.
            // But let's assume it might need a refresh or we can update the context if we exposed a setter.
            // For now, Firestore update is the source of truth.
            window.location.reload(); // Simple brute force to refresh context for now
        } catch (error) {
            console.error('Error updating workspace:', error);
            toast('Failed to update workspace', 'error');
        } finally {
            setSaving(false);
        }
    };

    const handleSaveNotifications = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!clientId) return;
        if (!canEditWorkspace) {
            toast('Only admins can update notification settings', 'error');
            return;
        }

        setNotificationsSaving(true);
        try {
            await updateDoc(doc(db, 'clients', clientId), {
                notificationPreferences,
            });
            toast('Notification preferences updated');
        } catch (error) {
            console.error('Error updating notification preferences:', error);
            toast('Failed to update notification preferences', 'error');
        } finally {
            setNotificationsSaving(false);
        }
    };

    return (
        <div className="settings-view">
            <h1>Workspace Settings</h1>

            <div className="settings-card">
                <h2>General</h2>
                {!canEditWorkspace && (
                    <p className="settings-note">
                        You have read-only access to workspace settings.
                    </p>
                )}
                <form onSubmit={handleSave} className="settings-form">
                    <div className="form-group">
                        <label>Workspace Name</label>
                        <input
                            type="text"
                            className="form-input"
                            value={name}
                            onChange={e => setName(e.target.value)}
                            required
                            disabled={!canEditWorkspace}
                        />
                        <p className="form-hint">This name is visible in the sidebar and navigation.</p>
                    </div>

                    <div className="form-group">
                        <label>Logo URL</label>
                        <input
                            type="url"
                            className="form-input"
                            value={logo}
                            onChange={e => setLogo(e.target.value)}
                            placeholder="https://example.com/logo.png"
                            disabled={!canEditWorkspace}
                        />
                        <p className="form-hint">Square image recommended (PNG or JPG).</p>
                        {logo && (
                            <div className="logo-preview">
                                <p className="preview-label">Preview:</p>
                                <img
                                    src={toEmbeddableImageUrl(logo)}
                                    alt="Logo Preview"
                                    className="preview-image"
                                    onError={(e) => (e.currentTarget.style.display = 'none')}
                                />
                            </div>
                        )}
                    </div>

                    <div className="form-actions">
                        <button type="submit" className="btn btn--primary" disabled={!canEditWorkspace || saving || (name === clientName && logo === (clientLogo || ''))}>
                            {saving ? 'Saving...' : 'Save Changes'}
                        </button>
                    </div>
                </form>
            </div>

            <div className="settings-card">
                <h2>Notifications</h2>
                <p className="settings-note">Control which workflow emails are sent for this workspace.</p>

                <form onSubmit={handleSaveNotifications} className="settings-form">
                    <div className="settings-toggle-group">
                        <label className="settings-toggle-row settings-toggle-row--highlight">
                            <div>
                                <div className="settings-toggle-label">Critical updates only</div>
                                <div className="settings-toggle-description">
                                    Only send emails for Rejected, Error, and Posted events. Suppresses pending approval and change note emails to reduce noise.
                                </div>
                            </div>
                            <input
                                type="checkbox"
                                checked={notificationPreferences.criticalOnly ?? false}
                                onChange={(event) => {
                                    setNotificationPreferences((prev) => ({
                                        ...prev,
                                        criticalOnly: event.target.checked,
                                    }));
                                }}
                                disabled={!canEditWorkspace || notificationsSaving}
                            />
                        </label>
                    </div>

                    <div className={`settings-toggle-list ${notificationPreferences.criticalOnly ? 'settings-toggle-list--disabled' : ''}`}>
                        {NOTIFICATION_OPTIONS.map((option) => (
                            <label key={option.key} className="settings-toggle-row">
                                <div>
                                    <div className="settings-toggle-label">{option.label}</div>
                                    <div className="settings-toggle-description">{option.description}</div>
                                </div>
                                <input
                                    type="checkbox"
                                    checked={notificationPreferences[option.key]}
                                    onChange={(event) => {
                                        const checked = event.target.checked;
                                        setNotificationPreferences((prev) => ({
                                            ...prev,
                                            [option.key]: checked,
                                        }));
                                    }}
                                    disabled={!canEditWorkspace || notificationsSaving || notificationPreferences.criticalOnly}
                                />
                            </label>
                        ))}
                    </div>

                    <div className="form-actions">
                        <button type="submit" className="btn btn--primary" disabled={!canEditWorkspace || notificationsSaving}>
                            {notificationsSaving ? 'Saving...' : 'Save Notifications'}
                        </button>
                    </div>
                </form>
            </div>

            <TeamSettings />
        </div>
    );
}
