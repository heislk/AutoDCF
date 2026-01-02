'use client';

import { useState, useEffect, useRef, useCallback } from 'react';

interface SearchResult {
    cik: string;
    name: string;
    ticker: string;
}

interface Props {
    onSelect: (cik: string, ticker: string) => void;
}

export default function SearchBar({ onSelect }: Props) {
    const [query, setQuery] = useState('');
    const [results, setResults] = useState<SearchResult[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isOpen, setIsOpen] = useState(false);
    const [selectedIndex, setSelectedIndex] = useState(-1);
    const inputRef = useRef<HTMLInputElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);

    const searchCompanies = useCallback(async (searchQuery: string) => {
        if (searchQuery.length < 1) {
            setResults([]);
            return;
        }
        setIsLoading(true);
        try {
            const response = await fetch(`/api/search?q=${encodeURIComponent(searchQuery)}`);
            const data = await response.json();
            setResults(data.slice(0, 8));
            setIsOpen(true);
        } catch {
            setResults([]);
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        const timer = setTimeout(() => {
            if (query) searchCompanies(query);
        }, 200);
        return () => clearTimeout(timer);
    }, [query, searchCompanies]);

    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (!isOpen || results.length === 0) return;
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            setSelectedIndex(prev => (prev < results.length - 1 ? prev + 1 : prev));
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setSelectedIndex(prev => (prev > 0 ? prev - 1 : prev));
        } else if (e.key === 'Enter' && selectedIndex >= 0) {
            e.preventDefault();
            const selected = results[selectedIndex];
            onSelect(selected.cik, selected.ticker);
            setIsOpen(false);
        } else if (e.key === 'Escape') {
            setIsOpen(false);
        }
    };

    const handleSelect = (result: SearchResult) => {
        onSelect(result.cik, result.ticker);
        setIsOpen(false);
    };

    return (
        <div ref={containerRef} className="relative">
            <div className="relative">
                <input
                    ref={inputRef}
                    type="text"
                    value={query}
                    onChange={(e) => {
                        setQuery(e.target.value);
                        setSelectedIndex(-1);
                    }}
                    onFocus={() => query && setIsOpen(true)}
                    onKeyDown={handleKeyDown}
                    placeholder="Search by ticker or company name"
                    className="w-full px-4 py-3 bg-[var(--bg-secondary)] border border-[var(--border-subtle)] rounded-lg text-[var(--text-primary)] placeholder-[var(--text-tertiary)] focus:outline-none focus:border-[var(--accent-blue)] transition-colors"
                />
                {isLoading && (
                    <div className="absolute right-4 top-1/2 -translate-y-1/2">
                        <div className="spinner w-4 h-4" />
                    </div>
                )}
            </div>
            {isOpen && results.length > 0 && (
                <div className="absolute z-50 w-full mt-2 bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-lg shadow-lg overflow-hidden">
                    {results.map((result, index) => (
                        <button
                            key={result.cik}
                            onClick={() => handleSelect(result)}
                            onMouseEnter={() => setSelectedIndex(index)}
                            className={`w-full px-4 py-3 text-left flex items-center justify-between transition-colors ${index === selectedIndex
                                    ? 'bg-[var(--bg-tertiary)]'
                                    : 'hover:bg-[var(--bg-tertiary)]'
                                }`}
                        >
                            <span className="text-[var(--text-secondary)] truncate flex-1 mr-3">
                                {result.name}
                            </span>
                            <span className="text-mono text-sm font-medium text-[var(--text-primary)]">
                                {result.ticker}
                            </span>
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}
