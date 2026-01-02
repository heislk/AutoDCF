'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import SearchBar from '@/components/SearchBar';

export default function Home() {
    const router = useRouter();
    const [isSearching, setIsSearching] = useState(false);

    const popularTickers = [
        { symbol: 'AAPL', name: 'Apple', cik: '320193' },
        { symbol: 'MSFT', name: 'Microsoft', cik: '789019' },
        { symbol: 'GOOGL', name: 'Alphabet', cik: '1652044' },
        { symbol: 'AMZN', name: 'Amazon', cik: '1018724' },
        { symbol: 'NVDA', name: 'NVIDIA', cik: '1045810' },
        { symbol: 'META', name: 'Meta', cik: '1326801' },
    ];

    const handleCompanySelect = (cik: string, ticker: string) => {
        setIsSearching(true);
        router.push(`/company/${cik}?ticker=${ticker}`);
    };

    return (
        <main className="min-h-screen bg-[var(--bg-primary)]">
            <div className="max-w-3xl mx-auto px-6 py-24">
                <div className="text-center mb-12">
                    <h1 className="text-4xl font-bold text-[var(--text-primary)] mb-3 tracking-tight">
                        DCF Valuation
                    </h1>
                    <p className="text-[var(--text-secondary)] text-lg">
                        Institutional-grade discounted cash flow analysis
                    </p>
                </div>

                <div className="mb-12">
                    <SearchBar onSelect={handleCompanySelect} />
                </div>

                <div className="space-y-4">
                    <p className="text-xs text-[var(--text-tertiary)] uppercase tracking-wider font-medium">
                        Quick access
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        {popularTickers.map(({ symbol, name, cik }) => (
                            <button
                                key={symbol}
                                onClick={() => handleCompanySelect(cik, symbol)}
                                disabled={isSearching}
                                className="card text-left hover:border-[var(--border-default)] transition-colors disabled:opacity-50"
                            >
                                <span className="text-mono text-[var(--text-primary)] font-semibold">
                                    {symbol}
                                </span>
                                <span className="block text-sm text-[var(--text-tertiary)] mt-1">
                                    {name}
                                </span>
                            </button>
                        ))}
                    </div>
                </div>

                <div className="mt-20 pt-8 border-t border-[var(--border-subtle)]">
                    <div className="grid grid-cols-3 gap-6 text-center">
                        <div>
                            <div className="text-2xl font-bold text-mono text-[var(--text-primary)]">10Y</div>
                            <div className="text-xs text-[var(--text-tertiary)] mt-1">Projection Period</div>
                        </div>
                        <div>
                            <div className="text-2xl font-bold text-mono text-[var(--text-primary)]">3</div>
                            <div className="text-xs text-[var(--text-tertiary)] mt-1">Growth Stages</div>
                        </div>
                        <div>
                            <div className="text-2xl font-bold text-mono text-[var(--text-primary)]">CAPM</div>
                            <div className="text-xs text-[var(--text-tertiary)] mt-1">WACC Model</div>
                        </div>
                    </div>
                </div>

                <footer className="mt-16 text-center">
                    <p className="text-xs text-[var(--text-tertiary)]">
                        Data from SEC EDGAR · Not financial advice
                    </p>
                </footer>
            </div>
        </main>
    );
}
