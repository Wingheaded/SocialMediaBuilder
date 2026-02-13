// PostFilters — dropdown filters for month, brand, status, format
import { useBrands } from '../../hooks/useBrands';
import { MONTHS } from '../../types';
import type { PostFilters as Filters, PostStatus, PostFormat } from '../../types';
import './PostFilters.css';

const STATUS_OPTIONS: { value: PostStatus; label: string }[] = [
    { value: 'draft', label: 'Draft' },
    { value: 'ready', label: 'Ready' },
    { value: 'pending_approval', label: 'Pending Approval' },
    { value: 'approved', label: 'Approved' },
    { value: 'rejected', label: 'Rejected' },
    { value: 'scheduled', label: 'Scheduled' },
    { value: 'posted', label: 'Posted' },
    { value: 'error', label: 'Error' },
    { value: 'overdue' as PostStatus, label: '⚠️ Overdue' }, // Custom option
];

const FORMAT_OPTIONS: { value: PostFormat; label: string }[] = [
    { value: 'image', label: 'Image' },
    { value: 'video', label: 'Video' },
    { value: 'carousel', label: 'Carousel' },
    { value: 'reel', label: 'Reel' },
    { value: 'story', label: 'Story' },
    { value: 'text', label: 'Text' },
];

interface PostFiltersProps {
    filters: Filters;
    onChange: (filters: Filters) => void;
}

export function PostFilters({ filters, onChange }: PostFiltersProps) {
    const { brands } = useBrands();

    const updateFilter = (key: keyof Filters, value: string) => {
        if (key === 'status' && value === 'overdue') {
            onChange({ ...filters, status: undefined, overdue: true });
        } else if (key === 'status') {
            onChange({ ...filters, status: value as PostStatus || undefined, overdue: undefined });
        } else {
            onChange({ ...filters, [key]: value || undefined });
        }
    };

    const activeCount = Object.values(filters).filter(v => v !== undefined && v !== '' && v !== false).length;

    const clearAll = () => onChange({});

    return (
        <div className="post-filters">
            <div className="post-filters-list">
                <select
                    value={filters.month || ''}
                    onChange={e => updateFilter('month', e.target.value)}
                    className="filter-select"
                >
                    <option value="">All Months</option>
                    {MONTHS.map(m => (
                        <option key={m} value={m}>{m}</option>
                    ))}
                </select>

                <select
                    value={filters.brandId || ''}
                    onChange={e => updateFilter('brandId', e.target.value)}
                    className="filter-select"
                >
                    <option value="">All Brands</option>
                    {brands.map(b => (
                        <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                </select>

                <select
                    value={filters.overdue ? 'overdue' : filters.status || ''}
                    onChange={e => updateFilter('status', e.target.value)}
                    className="filter-select"
                >
                    <option value="">All Status</option>
                    {STATUS_OPTIONS.map(s => (
                        <option key={s.value} value={s.value}>{s.label}</option>
                    ))}
                </select>

                <select
                    value={filters.format || ''}
                    onChange={e => updateFilter('format', e.target.value)}
                    className="filter-select"
                >
                    <option value="">All Formats</option>
                    {FORMAT_OPTIONS.map(f => (
                        <option key={f.value} value={f.value}>{f.label}</option>
                    ))}
                </select>
            </div>

            {activeCount > 0 && (
                <button className="filter-clear" onClick={clearAll}>
                    Clear filters ({activeCount})
                </button>
            )}
        </div>
    );
}
