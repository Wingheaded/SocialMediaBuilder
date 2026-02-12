// BrandFormDialog — Create/Edit Brand
import { useState, useEffect } from 'react';
import type { Brand } from '../../types';
import './BrandFormDialog.css';

interface BrandFormDialogProps {
    open: boolean;
    initialData?: Brand;
    onClose: () => void;
    onSave: (data: Omit<Brand, 'id' | 'createdAt'>) => Promise<void>;
    onDelete: (id: string) => Promise<void>;
}

export function BrandFormDialog({ open, initialData, onClose, onSave, onDelete }: BrandFormDialogProps) {
    const [name, setName] = useState('');
    const [color, setColor] = useState('#3B82F6'); // Default blue
    const [status, setStatus] = useState<'active' | 'inactive'>('active');
    const [loading, setLoading] = useState(false);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

    useEffect(() => {
        if (initialData) {
            setName(initialData.name);
            setColor(initialData.color);
            setStatus(initialData.status);
        } else {
            setName('');
            setColor('#3B82F6');
            setStatus('active');
        }
        setShowDeleteConfirm(false);
    }, [initialData, open]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            await onSave({ name, color, status });
        } catch (error) {
            console.error('Failed to save brand:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async () => {
        if (!initialData) return;
        setLoading(true);
        try {
            await onDelete(initialData.id);
        } catch (error) {
            console.error('Failed to delete brand:', error);
        } finally {
            setLoading(false);
        }
    };

    if (!open) return null;

    return (
        <div className="dialog-overlay">
            <div className="dialog-content">
                <div className="dialog-header">
                    <h2>{initialData ? 'Edit Brand' : 'New Brand'}</h2>
                    <button className="btn-close" onClick={onClose}>&times;</button>
                </div>

                <form onSubmit={handleSubmit} className="dialog-form">
                    <div className="form-group">
                        <label>Brand Name</label>
                        <input
                            type="text"
                            value={name}
                            onChange={e => setName(e.target.value)}
                            required
                            placeholder="e.g. Ketall"
                            className="form-input"
                        />
                    </div>

                    <div className="form-group">
                        <label>Brand Color</label>
                        <div className="color-picker-wrapper">
                            <input
                                type="color"
                                value={color}
                                onChange={e => setColor(e.target.value)}
                                className="color-input"
                            />
                            <input
                                type="text"
                                value={color}
                                onChange={e => setColor(e.target.value)}
                                className="form-input"
                                pattern="^#+([a-fA-F0-9]{6}|[a-fA-F0-9]{3})$"
                            />
                        </div>
                    </div>

                    <div className="form-group">
                        <label>Status</label>
                        <select
                            value={status}
                            onChange={e => setStatus(e.target.value as 'active' | 'inactive')}
                            className="form-select"
                        >
                            <option value="active">Active</option>
                            <option value="inactive">Inactive</option>
                        </select>
                    </div>

                    <div className="dialog-actions">
                        <button type="button" className="btn btn--secondary" onClick={onClose}>
                            Cancel
                        </button>
                        {initialData && !showDeleteConfirm && (
                            <button
                                type="button"
                                className="btn btn--danger"
                                onClick={() => setShowDeleteConfirm(true)}
                                style={{ marginRight: 'auto' }}
                            >
                                Delete
                            </button>
                        )}
                        {showDeleteConfirm ? (
                            <>
                                <span className="delete-confirm-text">Confirm delete?</span>
                                <button
                                    type="button"
                                    className="btn btn--danger"
                                    onClick={handleDelete}
                                    disabled={loading}
                                >
                                    Yes, Delete
                                </button>
                                <button
                                    type="button"
                                    className="btn btn--secondary"
                                    onClick={() => setShowDeleteConfirm(false)}
                                    disabled={loading}
                                >
                                    No
                                </button>
                            </>
                        ) : (
                            <button type="submit" className="btn btn--primary" disabled={loading}>
                                {loading ? 'Saving...' : 'Save Brand'}
                            </button>
                        )}
                    </div>
                </form>
            </div>
        </div>
    );
}
