'use client';

import { DCFScenario } from '@/types';

interface Props {
    scenarios: { bear: DCFScenario; base: DCFScenario; bull: DCFScenario };
    currentPrice?: number;
}

export default function DCFSummary({ scenarios, currentPrice }: Props) {
    const formatPrice = (value: number) => `$${value.toFixed(2)}`;
    const formatLarge = (value: number) => {
        if (value >= 1e12) return `$${(value / 1e12).toFixed(2)}T`;
        if (value >= 1e9) return `$${(value / 1e9).toFixed(2)}B`;
        return `$${(value / 1e6).toFixed(2)}M`;
    };

    const expectedValue =
        scenarios.bear.intrinsicValuePerShare * 0.25 +
        scenarios.base.intrinsicValuePerShare * 0.5 +
        scenarios.bull.intrinsicValuePerShare * 0.25;

    const scenarioData = [
        { key: 'bear', label: 'Bear', weight: '25%', scenario: scenarios.bear, color: 'var(--accent-red)' },
        { key: 'base', label: 'Base', weight: '50%', scenario: scenarios.base, color: 'var(--text-tertiary)' },
        { key: 'bull', label: 'Bull', weight: '25%', scenario: scenarios.bull, color: 'var(--accent-green)' },
    ];

    return (
        <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {scenarioData.map(({ key, label, weight, scenario, color }) => (
                    <div
                        key={key}
                        className="card"
                        style={{ borderLeft: `3px solid ${color}` }}
                    >
                        <div className="flex items-center justify-between mb-3">
                            <span className="text-sm font-medium text-[var(--text-secondary)]">{label}</span>
                            <span className="text-xs text-[var(--text-tertiary)]">{weight}</span>
                        </div>
                        <div className="text-mono text-2xl font-bold text-[var(--text-primary)]">
                            {formatPrice(scenario.intrinsicValuePerShare)}
                        </div>
                        <div className="mt-3 pt-3 border-t border-[var(--border-subtle)] grid grid-cols-2 gap-2 text-xs">
                            <div>
                                <span className="text-[var(--text-tertiary)]">EV</span>
                                <span className="block text-mono text-[var(--text-secondary)]">
                                    {formatLarge(scenario.enterpriseValue)}
                                </span>
                            </div>
                            <div>
                                <span className="text-[var(--text-tertiary)]">TV</span>
                                <span className="block text-mono text-[var(--text-secondary)]">
                                    {formatLarge(scenario.terminalValue)}
                                </span>
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            <div className="card">
                <div className="flex items-center justify-between">
                    <div>
                        <span className="text-sm text-[var(--text-tertiary)]">Expected Value</span>
                        <div className="text-mono text-3xl font-bold text-[var(--text-primary)]">
                            {formatPrice(expectedValue)}
                        </div>
                    </div>
                    {currentPrice && (
                        <div className="text-right">
                            <span className="text-sm text-[var(--text-tertiary)]">Current Price</span>
                            <div className="text-mono text-xl text-[var(--text-secondary)]">
                                {formatPrice(currentPrice)}
                            </div>
                            <span className={`text-sm ${expectedValue > currentPrice ? 'positive' : 'negative'}`}>
                                {expectedValue > currentPrice ? '▲' : '▼'}{' '}
                                {Math.abs(((expectedValue - currentPrice) / currentPrice) * 100).toFixed(1)}%
                            </span>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
