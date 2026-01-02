'use client';

import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend, Filler, ChartOptions } from 'chart.js';
import { Line, Bar } from 'react-chartjs-2';
import { FinancialData, DCFScenario } from '@/types';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend, Filler);

interface ChartProps {
    historicalData: FinancialData[];
    scenarios?: { bear: DCFScenario; base: DCFScenario; bull: DCFScenario };
}

const chartOptions: ChartOptions<'line' | 'bar'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
        legend: { display: true, position: 'top', labels: { color: '#71717a', font: { size: 11 }, usePointStyle: true, padding: 16 } },
        tooltip: { backgroundColor: '#18181b', titleColor: '#fafafa', bodyColor: '#a1a1aa', borderColor: '#27272a', borderWidth: 1, padding: 10 },
    },
    scales: {
        x: { grid: { color: '#27272a' }, ticks: { color: '#71717a', font: { size: 10 } } },
        y: { grid: { color: '#27272a' }, ticks: { color: '#71717a', font: { size: 10 } } },
    },
};

export function RevenueChart({ historicalData, scenarios }: ChartProps) {
    const currentYear = new Date().getFullYear();
    const historicalYears = historicalData.map(d => d.year.toString());
    const projectedYears = scenarios ? scenarios.base.projectedCashFlows.map((_, i) => (currentYear + i + 1).toString()) : [];
    const allLabels = [...historicalYears, ...projectedYears];

    return (
        <div className="card h-72">
            <h4 className="text-sm font-medium text-[var(--text-secondary)] mb-3">Revenue</h4>
            <div className="h-56">
                <Line
                    data={{
                        labels: allLabels,
                        datasets: [
                            { label: 'Historical', data: [...historicalData.map(d => d.revenue / 1e9), ...projectedYears.map(() => null)], borderColor: '#3b82f6', backgroundColor: 'rgba(59,130,246,0.1)', fill: true, tension: 0.3 },
                        ],
                    }}
                    options={{ ...chartOptions, scales: { ...chartOptions.scales, y: { ...chartOptions.scales?.y, ticks: { ...chartOptions.scales?.y?.ticks, callback: (v) => `$${v}B` } } } } as ChartOptions<'line'>}
                />
            </div>
        </div>
    );
}

export function EarningsChart({ historicalData }: { historicalData: FinancialData[] }) {
    return (
        <div className="card h-72">
            <h4 className="text-sm font-medium text-[var(--text-secondary)] mb-3">Net Income</h4>
            <div className="h-56">
                <Bar
                    data={{
                        labels: historicalData.map(d => d.year.toString()),
                        datasets: [{ label: 'Net Income', data: historicalData.map(d => d.netIncome / 1e9), backgroundColor: historicalData.map(d => d.netIncome >= 0 ? 'rgba(16,185,129,0.6)' : 'rgba(239,68,68,0.6)'), borderRadius: 4 }],
                    }}
                    options={{ ...chartOptions, plugins: { ...chartOptions.plugins, legend: { display: false } }, scales: { ...chartOptions.scales, y: { ...chartOptions.scales?.y, ticks: { ...chartOptions.scales?.y?.ticks, callback: (v) => `$${v}B` } } } } as ChartOptions<'bar'>}
                />
            </div>
        </div>
    );
}

export function FCFChart({ historicalData, scenarios }: ChartProps) {
    const currentYear = new Date().getFullYear();
    const historicalYears = historicalData.map(d => d.year.toString());
    const projectedYears = scenarios ? scenarios.base.projectedCashFlows.map((_, i) => (currentYear + i + 1).toString()) : [];

    return (
        <div className="card h-72">
            <h4 className="text-sm font-medium text-[var(--text-secondary)] mb-3">Free Cash Flow</h4>
            <div className="h-56">
                <Line
                    data={{
                        labels: [...historicalYears, ...projectedYears],
                        datasets: [
                            { label: 'Historical', data: [...historicalData.map(d => d.freeCashFlow / 1e9), ...projectedYears.map(() => null)], borderColor: '#06b6d4', backgroundColor: 'rgba(6,182,212,0.1)', fill: true, tension: 0.3 },
                            ...(scenarios ? [
                                { label: 'Base', data: [...historicalYears.map(() => null), ...scenarios.base.projectedCashFlows.map(v => v / 1e9)], borderColor: '#71717a', borderDash: [4, 4], tension: 0.3 },
                            ] : []),
                        ],
                    }}
                    options={{ ...chartOptions, scales: { ...chartOptions.scales, y: { ...chartOptions.scales?.y, ticks: { ...chartOptions.scales?.y?.ticks, callback: (v) => `$${v}B` } } } } as ChartOptions<'line'>}
                />
            </div>
        </div>
    );
}

export function GrowthMarginsChart({ historicalData }: { historicalData: FinancialData[] }) {
    const margins = historicalData.map(d => ((d.freeCashFlow / d.revenue) * 100).toFixed(1));
    const growth = historicalData.map((d, i) => i === 0 ? null : (((d.revenue - historicalData[i - 1].revenue) / historicalData[i - 1].revenue) * 100).toFixed(1));

    return (
        <div className="card h-72">
            <h4 className="text-sm font-medium text-[var(--text-secondary)] mb-3">Growth & Margins</h4>
            <div className="h-56">
                <Line
                    data={{
                        labels: historicalData.map(d => d.year.toString()),
                        datasets: [
                            { label: 'FCF Margin', data: margins, borderColor: '#8b5cf6', tension: 0.3, yAxisID: 'y' },
                            { label: 'Revenue Growth', data: growth, borderColor: '#f59e0b', tension: 0.3, yAxisID: 'y' },
                        ],
                    }}
                    options={{ ...chartOptions, scales: { ...chartOptions.scales, y: { ...chartOptions.scales?.y, ticks: { ...chartOptions.scales?.y?.ticks, callback: (v) => `${v}%` } } } } as ChartOptions<'line'>}
                />
            </div>
        </div>
    );
}
