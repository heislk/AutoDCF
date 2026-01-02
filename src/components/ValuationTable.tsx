'use client';

import { DCFScenario, FinancialData } from '@/types';

interface Props {
    scenarios: { bear: DCFScenario; base: DCFScenario; bull: DCFScenario };
    historicalData: FinancialData[];
}

export default function ValuationTable({ scenarios }: Props) {
    const formatB = (v: number) => `$${(v / 1e9).toFixed(1)}B`;
    const currentYear = new Date().getFullYear();
    const years = scenarios.base.projectedCashFlows.map((_, i) => currentYear + i + 1);

    return (
        <div className="card overflow-x-auto">
            <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-4">Projected Cash Flows</h3>
            <table className="table text-xs">
                <thead>
                    <tr>
                        <th>Scenario</th>
                        {years.map(y => <th key={y} className="text-right">{y}</th>)}
                        <th className="text-right">Terminal</th>
                        <th className="text-right">EV</th>
                    </tr>
                </thead>
                <tbody>
                    {(['bear', 'base', 'bull'] as const).map(key => {
                        const s = scenarios[key];
                        return (
                            <tr key={key}>
                                <td className="text-[var(--text-secondary)] capitalize">{key}</td>
                                {s.projectedCashFlows.map((cf, i) => (
                                    <td key={i} className="text-right">{formatB(cf)}</td>
                                ))}
                                <td className="text-right">{formatB(s.terminalValue)}</td>
                                <td className="text-right font-medium">{formatB(s.enterpriseValue)}</td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
}
