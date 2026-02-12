import { useState, useRef } from 'react';
import { useWorkspace } from '../../contexts/WorkspaceContext';
import { db } from '../../lib/firebase';
import { Timestamp, collection, doc, writeBatch } from 'firebase/firestore';
import { parsePostCsv } from '../../utils/csvParser';
import type { ParseResult } from '../../utils/csvParser';
import { useToast } from '../common/Toast';
import './CsvImport.css';

export function CsvImport() {
    const { clientId, role } = useWorkspace();
    const { toast } = useToast();
    const [file, setFile] = useState<File | null>(null);
    const [previewData, setPreviewData] = useState<ParseResult | null>(null);
    const [importing, setImporting] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    if (role !== 'admin') {
        return <div className="p-6">Access Denied. Admins only.</div>;
    }

    const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const selectedFile = e.target.files?.[0];
        if (selectedFile) {
            setFile(selectedFile);
            const result = await parsePostCsv(selectedFile);
            setPreviewData(result);
        }
    };

    const handleImport = async () => {
        if (!previewData?.data.length || !clientId) return;

        setImporting(true);
        const batch = writeBatch(db);
        const postsRef = collection(db, 'clients', clientId, 'posts');
        let count = 0;

        try {
            previewData.data.forEach(post => {
                const newDocRef = doc(postsRef);
                batch.set(newDocRef, {
                    ...post,
                    createdAt: new Date(),
                    updatedAt: new Date(),
                    clientId
                });
                count++;
            });

            await batch.commit();
            toast(`Successfully imported ${count} posts`);
            setFile(null);
            setPreviewData(null);
            if (fileInputRef.current) fileInputRef.current.value = '';
        } catch (error) {
            console.error('Import failed:', error);
            toast('Failed to import posts', 'error');
        } finally {
            setImporting(false);
        }
    };

    return (
        <div className="csv-import-page">
            <div className="import-header">
                <h1>Import Posts</h1>
                <p>Upload a CSV file to bulk create posts.</p>
            </div>

            <div className="import-card">
                <div
                    className="upload-area"
                    onClick={() => fileInputRef.current?.click()}
                >
                    <span className="upload-icon">📄</span>
                    <h3>Click to upload CSV</h3>
                    <p>{file ? file.name : 'Drag and drop or select file'}</p>
                    <input
                        type="file"
                        ref={fileInputRef}
                        className="file-input"
                        accept=".csv"
                        onChange={handleFileSelect}
                    />
                </div>

                {previewData && (
                    <div className="preview-section">
                        <div className="preview-header">
                            <h2>Preview ({previewData.data.length} posts)</h2>
                            <button
                                className="btn btn--primary"
                                onClick={handleImport}
                                disabled={importing || previewData.errors.length > 0}
                            >
                                {importing ? 'Importing...' : 'Run Import'}
                            </button>
                        </div>

                        {previewData.errors.length > 0 && (
                            <div className="error-list">
                                <h4>Errors found:</h4>
                                <ul>
                                    {previewData.errors.map((err, i) => <li key={i}>{err}</li>)}
                                </ul>
                            </div>
                        )}

                        <div className="preview-table-container">
                            <table className="preview-table">
                                <thead>
                                    <tr>
                                        <th>Title</th>
                                        <th>Date</th>
                                        <th>Format</th>
                                        <th>Status</th>
                                        <th>Brand ID</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {previewData.data.slice(0, 5).map((row, i) => (
                                        <tr key={i}>
                                            <td>{row.title}</td>
                                            <td>
                                                {row.scheduledFor instanceof Timestamp
                                                    ? row.scheduledFor.toDate().toLocaleDateString()
                                                    : '-'}
                                            </td>
                                            <td>{row.format}</td>
                                            <td><span className={`status-badge status-${row.status}`}>{row.status}</span></td>
                                            <td>{row.brandId || <span className="text-error">Missing</span>}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                            {previewData.data.length > 5 && (
                                <p className="p-4 text-center text-secondary">
                                    ...and {previewData.data.length - 5} more
                                </p>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
