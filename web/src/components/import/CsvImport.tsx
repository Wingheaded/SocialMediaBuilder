import { useMemo, useRef, useState } from 'react';
import { useWorkspace } from '../../contexts/WorkspaceContext';
import { db } from '../../lib/firebase';
import { collection, doc, writeBatch } from 'firebase/firestore';
import { useAuth } from '../../contexts/AuthContext';
import { useBrands } from '../../hooks/useBrands';
import { parsePostCsv } from '../../utils/csvParser';
import type { ParseResult } from '../../utils/csvParser';
import { syncPostIdsToChronologicalOrder } from '../../services/posts';
import { canManageWorkspace } from '../../permissions/acl';
import { useToast } from '../common/Toast';
import './CsvImport.css';

const REQUIRED_HEADERS = ['title', 'platform'];
const OPTIONAL_HEADERS = ['brand', 'copy', 'date', 'format', 'status', 'publishedUrl', 'error'];

const TEMPLATE_CSV = [
    'title,copy,date,platform,format,status,brand,publishedUrl,error',
    '"Launch post","New campaign starts today","14/02/2026","linkedin","image","scheduled","Comporta","",""',
].join('\n');

function normalizeValue(value: string): string {
    return value.trim().toLowerCase();
}

export function CsvImport() {
    const { user } = useAuth();
    const { clientId, role } = useWorkspace();
    const { brands, loading: brandsLoading } = useBrands();
    const { toast } = useToast();
    const [file, setFile] = useState<File | null>(null);
    const [previewData, setPreviewData] = useState<ParseResult | null>(null);
    const [importing, setImporting] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    if (!canManageWorkspace(role)) {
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

    const handleDownloadTemplate = () => {
        const blob = new Blob(['\uFEFF' + TEMPLATE_CSV], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'posts-import-template.csv';
        link.click();
        URL.revokeObjectURL(url);
    };

    const knownBrandIds = useMemo(() => new Set(brands.map(brand => brand.id)), [brands]);
    const brandIdToName = useMemo(
        () => new Map(brands.map(brand => [brand.id, brand.name])),
        [brands]
    );
    const brandNameToId = useMemo(() => {
        const map = new Map<string, string>();
        brands.forEach((brand) => {
            map.set(normalizeValue(brand.name), brand.id);
        });
        return map;
    }, [brands]);
    const hasSingleBrand = brands.length === 1;
    const singleBrand = hasSingleBrand ? brands[0] : null;

    const missingRequiredHeaders = useMemo(() => {
        if (!previewData) return [];
        return REQUIRED_HEADERS.filter(header => !previewData.headers.includes(header));
    }, [previewData]);

    const resolvedRows = useMemo(() => {
        if (!previewData) return [];

        return previewData.data.map((post) => {
            const rawBrandValue = String(post.brandId || '').trim();
            let resolvedBrandId = '';

            if (rawBrandValue) {
                if (knownBrandIds.has(rawBrandValue)) {
                    resolvedBrandId = rawBrandValue;
                } else {
                    resolvedBrandId = brandNameToId.get(normalizeValue(rawBrandValue)) || '';
                }
            } else if (singleBrand) {
                resolvedBrandId = singleBrand.id;
            }

            return {
                post,
                rawBrandValue,
                resolvedBrandId,
            };
        });
    }, [brandNameToId, knownBrandIds, previewData, singleBrand]);

    const brandResolutionErrors = useMemo(() => {
        if (!previewData || brandsLoading) return [];

        if (brands.length === 0) {
            return ['No brands found. Create at least one brand before importing posts.'];
        }

        const unknownBrands = new Set<string>();
        let missingBrandCount = 0;

        resolvedRows.forEach(({ rawBrandValue, resolvedBrandId }) => {
            if (resolvedBrandId) return;
            if (!rawBrandValue) {
                missingBrandCount += 1;
                return;
            }
            unknownBrands.add(rawBrandValue);
        });

        const errors: string[] = [];

        if (unknownBrands.size > 0) {
            errors.push(`Unknown brand names: ${Array.from(unknownBrands).join(', ')}. Use an existing brand name from this workspace.`);
        }

        if (missingBrandCount > 0 && brands.length > 1) {
            errors.push(`Missing brand on ${missingBrandCount} row(s). Add the "brand" column with an existing brand name on each row.`);
        }

        return errors;
    }, [brands.length, brandsLoading, previewData, resolvedRows]);

    const blockingErrors = useMemo(() => {
        const errors = previewData ? [...previewData.errors] : [];

        if (missingRequiredHeaders.length > 0) {
            errors.unshift(`Missing required columns: ${missingRequiredHeaders.join(', ')}`);
        }

        errors.push(...brandResolutionErrors);

        return errors;
    }, [brandResolutionErrors, missingRequiredHeaders, previewData]);

    const canImport = resolvedRows.length > 0 && blockingErrors.length === 0 && !importing;

    const handleImport = async () => {
        if (!previewData?.data.length || !clientId || !canImport) return;

        setImporting(true);
        const batch = writeBatch(db);
        const postsRef = collection(db, 'clients', clientId, 'posts');
        let count = 0;

        try {
            resolvedRows.forEach(({ post, resolvedBrandId }) => {
                const newDocRef = doc(postsRef);

                batch.set(newDocRef, {
                    title: post.title || 'Untitled Post',
                    copy: post.copy || '',
                    platform: post.platform,
                    format: post.format || 'image',
                    status: post.status || 'draft',
                    brandId: resolvedBrandId,
                    month: post.month,
                    postId: post.postId || null,
                    scheduledFor: post.scheduledFor || null,
                    publishedUrl: post.publishedUrl || null,
                    error: post.error || null,
                    createdAt: new Date(),
                    updatedAt: new Date(),
                    createdBy: user?.uid || 'csv-import',
                    updatedBy: user?.uid || 'csv-import',
                    clientId
                });
                count++;
            });

            await batch.commit();
            await syncPostIdsToChronologicalOrder(clientId);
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
                <div className="import-guidelines">
                    <div className="guidelines-header">
                        <h2>Before you upload</h2>
                        <button type="button" className="template-download-btn" onClick={handleDownloadTemplate}>
                            Download CSV template
                        </button>
                    </div>

                    <p className="guidelines-subtext">Use UTF-8 CSV with the first row as headers. Use brand name in the <code>brand</code> column.</p>

                    <div className="guidelines-grid">
                        <div className="guideline-block">
                            <h3>Must have</h3>
                            <ul>
                                <li><code>title</code> - Post title</li>
                                <li><code>platform</code> - linkedin, instagram, facebook, tiktok, youtube</li>
                                <li><code>brand</code> - brand name (recommended)</li>
                            </ul>
                        </div>

                        <div className="guideline-block">
                            <h3>Optional columns</h3>
                            <ul>
                                <li><code>copy</code> - post body text</li>
                                <li><code>date</code> - use DD/MM/YYYY</li>
                                <li><code>format</code> - image, video, carousel, reel, story, text</li>
                                <li><code>status</code> - draft, ready, pending_approval, approved, rejected, scheduled, posted, error</li>
                                <li><code>publishedUrl</code> - required if status is posted</li>
                                <li><code>error</code> - required if status is error</li>
                            </ul>
                        </div>
                    </div>

                    <p className="guidelines-columns">Recommended full template: {REQUIRED_HEADERS.concat(OPTIONAL_HEADERS).join(', ')}</p>

                    <div className="brand-ids-box">
                        <h3>Available brands</h3>
                        {brandsLoading ? (
                            <p>Loading brands...</p>
                        ) : brands.length === 0 ? (
                            <p>No brands found. Create at least one brand before importing posts.</p>
                        ) : hasSingleBrand ? (
                            <p>Only one brand found: <strong>{singleBrand?.name}</strong>. You can leave <code>brand</code> empty and it will be auto-filled.</p>
                        ) : (
                            <ul className="brand-list">
                                {brands.map((brand) => (
                                    <li key={brand.id}>
                                        <span>{brand.name}</span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                </div>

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
                            <h2>Preview ({resolvedRows.length} valid rows)</h2>
                            <button
                                className="btn btn--primary"
                                onClick={handleImport}
                                disabled={!canImport}
                            >
                                {importing ? 'Importing...' : 'Run Import'}
                            </button>
                        </div>

                        {blockingErrors.length > 0 && (
                            <div className="error-list">
                                <h4>Blocking issues found:</h4>
                                <ul>
                                    {blockingErrors.map((err, i) => <li key={i}>{err}</li>)}
                                </ul>
                            </div>
                        )}

                        <div className="preview-table-container">
                            <table className="preview-table">
                                <thead>
                                    <tr>
                                        <th>Title</th>
                                        <th>Date</th>
                                        <th>Platform</th>
                                        <th>Format</th>
                                        <th>Status</th>
                                        <th>Brand</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {resolvedRows.slice(0, 5).map(({ post: row, resolvedBrandId, rawBrandValue }, i) => (
                                        <tr key={i}>
                                            <td>{row.title}</td>
                                            <td>
                                                {row.scheduledFor instanceof Date
                                                    ? row.scheduledFor.toLocaleDateString('pt-PT')
                                                    : '-'}
                                            </td>
                                            <td>{row.platform || '-'}</td>
                                            <td>{row.format}</td>
                                            <td><span className={`status-badge status-${row.status}`}>{row.status}</span></td>
                                            <td>
                                                {resolvedBrandId
                                                    ? `${brandIdToName.get(resolvedBrandId) || resolvedBrandId}`
                                                    : rawBrandValue || <span className="text-error">Missing</span>}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                            {resolvedRows.length > 5 && (
                                <p className="p-4 text-center text-secondary">
                                    ...and {resolvedRows.length - 5} more
                                </p>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
