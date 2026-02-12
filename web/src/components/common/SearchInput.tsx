// SearchInput — debounced search field
import { useState, useEffect, useRef } from 'react';
import './SearchInput.css';

function SearchIcon() {
    return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" />
        </svg>
    );
}

function ClearIcon() {
    return (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M18 6 6 18" /><path d="m6 6 12 12" />
        </svg>
    );
}

interface SearchInputProps {
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    debounceMs?: number;
}

export function SearchInput({ value, onChange, placeholder = 'Search...', debounceMs = 300 }: SearchInputProps) {
    const [local, setLocal] = useState(value);
    const timerRef = useRef<ReturnType<typeof setTimeout>>(undefined);

    useEffect(() => { setLocal(value); }, [value]);

    const handleChange = (val: string) => {
        setLocal(val);
        clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => onChange(val), debounceMs);
    };

    const handleClear = () => {
        setLocal('');
        onChange('');
    };

    return (
        <div className="search-input">
            <SearchIcon />
            <input
                type="text"
                value={local}
                onChange={e => handleChange(e.target.value)}
                placeholder={placeholder}
                className="search-input-field"
            />
            {local && (
                <button className="search-input-clear" onClick={handleClear} aria-label="Clear search">
                    <ClearIcon />
                </button>
            )}
        </div>
    );
}
