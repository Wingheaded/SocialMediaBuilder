// SettingsView — Workspace settings
import { useState, useEffect } from 'react';
import { useWorkspace } from '../../contexts/WorkspaceContext';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useToast } from '../common/Toast';
import { toEmbeddableImageUrl } from '../../utils/imageUrl';
import { TeamSettings } from './TeamSettings';
import './SettingsView.css';

export function SettingsView() {
    const { clientId, clientName, clientLogo, role } = useWorkspace();
    const { toast } = useToast();
    const [name, setName] = useState(clientName);
    const [logo, setLogo] = useState(clientLogo || '');
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        setName(clientName);
        setLogo(clientLogo || '');
    }, [clientName, clientLogo]);

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!clientId) return;
        if (role !== 'admin') {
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

    return (
        <div className="settings-view">
            <h1>Workspace Settings</h1>

            <div className="settings-card">
                <h2>General</h2>
                {role !== 'admin' && (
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
                            disabled={role !== 'admin'}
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
                            disabled={role !== 'admin'}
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
                        <button type="submit" className="btn btn--primary" disabled={role !== 'admin' || saving || (name === clientName && logo === (clientLogo || ''))}>
                            {saving ? 'Saving...' : 'Save Changes'}
                        </button>
                    </div>
                </form>
            </div>

            <TeamSettings />
        </div>
    );
}
