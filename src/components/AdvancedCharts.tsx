'use client';

import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, BarElement, ArcElement, RadialLinearScale, Title, Tooltip, Legend, Filler, ChartOptions } from 'chart.js';
import { Line, Bar, Doughnut, Radar } from 'react-chartjs-2';
import { FinancialData, DCFScenario } from '@/types';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, ArcElement, RadialLinearScale, Title, Tooltip, Legend, Filler);

interface ChartProps { data: FinancialData[]; scenarios?: { bear: DCFScenario; base: DCFScenario; bull: DCFScenario }; }

const colors = {
    blue: { main: '#3b82f6', bg: 'rgba(59, 130, 246, 0.1)', border: 'rgba(59, 130, 246, 0.8)' },
    green: { main: '#10b981', bg: 'rgba(16, 185, 129, 0.1)', border: 'rgba(16, 185, 129, 0.8)' },
    red: { main: '#ef4444', bg: 'rgba(239, 68, 68, 0.1)', border: 'rgba(239, 68, 68, 0.8)' },
    purple: { main: '#8b5cf6', bg: 'rgba(139, 92, 246, 0.1)', border: 'rgba(139, 92, 246, 0.8)' },
    orange: { main: '#f59e0b', bg: 'rgba(245, 158, 11, 0.1)', border: 'rgba(245, 158, 11, 0.8)' },
    cyan: { main: '#06b6d4', bg: 'rgba(6, 182, 212, 0.1)', border: 'rgba(6, 182, 212, 0.8)' },
    gray: { main: '#71717a', bg: 'rgba(113, 113, 122, 0.1)', border: 'rgba(113, 113, 122, 0.8)' },
};

const baseOptions: ChartOptions<'line' | 'bar'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
        legend: { display: true, position: 'top', labels: { color: '#71717a', font: { size: 10 }, usePointStyle: true } },
        tooltip: { backgroundColor: '#18181b', titleColor: '#fafafa', bodyColor: '#a1a1aa', borderColor: '#27272a', borderWidth: 1 },
    },
    scales: {
        x: { grid: { color: '#27272a' }, ticks: { color: '#71717a', font: { size: 10 } } },
        y: { grid: { color: '#27272a' }, ticks: { color: '#71717a', font: { size: 10 } } },
    },
};

export function GrossProfitMarginChart({ data }: ChartProps) {
    const margins = data.map(d => (d.netIncome / d.revenue) * 100);
    return (
        <div className="card h-64">
            <h4 className="text-sm font-medium text-[var(--text-secondary)] mb-2">Net Profit Margin</h4>
            <div className="h-48">
                <Line data={{ labels: data.map(d => d.year.toString()), datasets: [{ label: 'Margin', data: margins, borderColor: colors.green.main, backgroundColor: colors.green.bg, fill: true, tension: 0.4 }] }} options={{ ...baseOptions, plugins: { ...baseOptions.plugins, legend: { display: false } }, scales: { ...baseOptions.scales, y: { ...baseOptions.scales?.y, ticks: { callback: (v) => `${v}%` } } } } as ChartOptions<'line'>} />
            </div>
        </div>
    );
}

export function FCFMarginChart({ data }: ChartProps) {
    const margins = data.map(d => d.revenue > 0 ? (d.freeCashFlow / d.revenue) * 100 : 0);
    return (
        <div className="card h-64">
            <h4 className="text-sm font-medium text-[var(--text-secondary)] mb-2">FCF Margin</h4>
            <div className="h-48">
                <Line data={{ labels: data.map(d => d.year.toString()), datasets: [{ label: 'FCF Margin', data: margins, borderColor: colors.cyan.main, backgroundColor: colors.cyan.bg, fill: true, tension: 0.4 }] }} options={{ ...baseOptions, plugins: { ...baseOptions.plugins, legend: { display: false } }, scales: { ...baseOptions.scales, y: { ...baseOptions.scales?.y, ticks: { callback: (v) => `${v}%` } } } } as ChartOptions<'line'>} />
            </div>
        </div>
    );
}

export function OperatingLeverageChart({ data }: ChartProps) {
    const leverage = data.map((d, i) => { if (i === 0) return null; const prev = data[i - 1]; const revGrowth = (d.revenue - prev.revenue) / prev.revenue; const incGrowth = prev.netIncome !== 0 ? (d.netIncome - prev.netIncome) / Math.abs(prev.netIncome) : 0; return revGrowth !== 0 ? incGrowth / revGrowth : 0; });
    return (
        <div className="card h-64">
            <h4 className="text-sm font-medium text-[var(--text-secondary)] mb-2">Operating Leverage</h4>
            <div className="h-48">
                <Bar data={{ labels: data.map(d => d.year.toString()), datasets: [{ label: 'Leverage', data: leverage, backgroundColor: leverage.map(l => l && l > 1 ? colors.green.border : colors.red.border) }] }} options={{ ...baseOptions, plugins: { ...baseOptions.plugins, legend: { display: false } } } as ChartOptions<'bar'>} />
            </div>
        </div>
    );
}

export function RevenueGrowthYoYChart({ data }: ChartProps) {
    const growth = data.map((d, i) => i === 0 ? null : ((d.revenue - data[i - 1].revenue) / data[i - 1].revenue) * 100);
    return (
        <div className="card h-64">
            <h4 className="text-sm font-medium text-[var(--text-secondary)] mb-2">Revenue YoY Growth</h4>
            <div className="h-48">
                <Bar data={{ labels: data.map(d => d.year.toString()), datasets: [{ label: 'Growth', data: growth, backgroundColor: growth.map(g => g && g >= 0 ? colors.green.border : colors.red.border), borderRadius: 4 }] }} options={{ ...baseOptions, plugins: { ...baseOptions.plugins, legend: { display: false } }, scales: { ...baseOptions.scales, y: { ...baseOptions.scales?.y, ticks: { callback: (v) => `${v}%` } } } } as ChartOptions<'bar'>} />
            </div>
        </div>
    );
}

export function EarningsGrowthYoYChart({ data }: ChartProps) {
    const growth = data.map((d, i) => { if (i === 0 || data[i - 1].netIncome === 0) return null; return ((d.netIncome - data[i - 1].netIncome) / Math.abs(data[i - 1].netIncome)) * 100; });
    return (
        <div className="card h-64">
            <h4 className="text-sm font-medium text-[var(--text-secondary)] mb-2">Earnings YoY Growth</h4>
            <div className="h-48">
                <Bar data={{ labels: data.map(d => d.year.toString()), datasets: [{ label: 'Growth', data: growth, backgroundColor: growth.map(g => g && g >= 0 ? colors.blue.border : colors.red.border), borderRadius: 4 }] }} options={{ ...baseOptions, plugins: { ...baseOptions.plugins, legend: { display: false } }, scales: { ...baseOptions.scales, y: { ...baseOptions.scales?.y, ticks: { callback: (v) => `${v}%` } } } } as ChartOptions<'bar'>} />
            </div>
        </div>
    );
}

export function FCFGrowthYoYChart({ data }: ChartProps) {
    const growth = data.map((d, i) => { if (i === 0 || data[i - 1].freeCashFlow === 0) return null; return ((d.freeCashFlow - data[i - 1].freeCashFlow) / Math.abs(data[i - 1].freeCashFlow)) * 100; });
    return (
        <div className="card h-64">
            <h4 className="text-sm font-medium text-[var(--text-secondary)] mb-2">FCF YoY Growth</h4>
            <div className="h-48">
                <Bar data={{ labels: data.map(d => d.year.toString()), datasets: [{ label: 'Growth', data: growth, backgroundColor: growth.map(g => g && g >= 0 ? colors.cyan.border : colors.red.border), borderRadius: 4 }] }} options={{ ...baseOptions, plugins: { ...baseOptions.plugins, legend: { display: false } }, scales: { ...baseOptions.scales, y: { ...baseOptions.scales?.y, ticks: { callback: (v) => `${v}%` } } } } as ChartOptions<'bar'>} />
            </div>
        </div>
    );
}

export function CAGRComparisonChart({ data }: ChartProps) {
    const calcCAGR = (first: number, last: number, years: number) => first <= 0 || last <= 0 ? 0 : (Math.pow(last / first, 1 / years) - 1) * 100;
    const years = data.length - 1;
    const revCAGR = calcCAGR(data[0]?.revenue || 0, data[data.length - 1]?.revenue || 0, years);
    const incCAGR = calcCAGR(Math.abs(data[0]?.netIncome) || 1, Math.abs(data[data.length - 1]?.netIncome) || 1, years);
    const fcfCAGR = calcCAGR(Math.abs(data[0]?.freeCashFlow) || 1, Math.abs(data[data.length - 1]?.freeCashFlow) || 1, years);
    return (
        <div className="card h-64">
            <h4 className="text-sm font-medium text-[var(--text-secondary)] mb-2">{years}-Year CAGR</h4>
            <div className="h-48">
                <Bar data={{ labels: ['Revenue', 'Net Income', 'FCF'], datasets: [{ label: 'CAGR', data: [revCAGR, incCAGR, fcfCAGR], backgroundColor: [colors.blue.border, colors.green.border, colors.cyan.border], borderRadius: 4 }] }} options={{ ...baseOptions, indexAxis: 'y', plugins: { ...baseOptions.plugins, legend: { display: false } }, scales: { ...baseOptions.scales, x: { ...baseOptions.scales?.x, ticks: { callback: (v) => `${v}%` } } } } as ChartOptions<'bar'>} />
            </div>
        </div>
    );
}

export function CashFlowCompositionChart({ data }: ChartProps) {
    return (
        <div className="card h-64">
            <h4 className="text-sm font-medium text-[var(--text-secondary)] mb-2">Cash Flow Composition</h4>
            <div className="h-48">
                <Bar data={{ labels: data.map(d => d.year.toString()), datasets: [{ label: 'Net Income', data: data.map(d => d.netIncome / 1e9), backgroundColor: colors.blue.border }, { label: 'FCF', data: data.map(d => d.freeCashFlow / 1e9), backgroundColor: colors.green.border }] }} options={{ ...baseOptions, scales: { ...baseOptions.scales, y: { ...baseOptions.scales?.y, ticks: { callback: (v) => `$${v}B` } } } } as ChartOptions<'bar'>} />
            </div>
        </div>
    );
}

export function FCFConversionChart({ data }: ChartProps) {
    const conversion = data.map(d => d.netIncome !== 0 ? (d.freeCashFlow / d.netIncome) * 100 : 0);
    return (
        <div className="card h-64">
            <h4 className="text-sm font-medium text-[var(--text-secondary)] mb-2">FCF Conversion</h4>
            <div className="h-48">
                <Line data={{ labels: data.map(d => d.year.toString()), datasets: [{ label: 'FCF/NI', data: conversion, borderColor: colors.purple.main, backgroundColor: colors.purple.bg, fill: true, tension: 0.4 }, { label: '100%', data: data.map(() => 100), borderColor: 'rgba(255,255,255,0.3)', borderDash: [5, 5], pointRadius: 0 }] }} options={{ ...baseOptions, scales: { ...baseOptions.scales, y: { ...baseOptions.scales?.y, ticks: { callback: (v) => `${v}%` } } } } as ChartOptions<'line'>} />
            </div>
        </div>
    );
}

export function CumulativeFCFChart({ data }: ChartProps) {
    let cum = 0; const cumFCF = data.map(d => { cum += d.freeCashFlow; return cum / 1e9; });
    return (
        <div className="card h-64">
            <h4 className="text-sm font-medium text-[var(--text-secondary)] mb-2">Cumulative FCF</h4>
            <div className="h-48">
                <Line data={{ labels: data.map(d => d.year.toString()), datasets: [{ label: 'Cumulative', data: cumFCF, borderColor: colors.cyan.main, backgroundColor: colors.cyan.bg, fill: true, tension: 0.4 }] }} options={{ ...baseOptions, plugins: { ...baseOptions.plugins, legend: { display: false } }, scales: { ...baseOptions.scales, y: { ...baseOptions.scales?.y, ticks: { callback: (v) => `$${v}B` } } } } as ChartOptions<'line'>} />
            </div>
        </div>
    );
}

export function DCFWaterfallChart({ scenarios }: { scenarios: { bear: DCFScenario; base: DCFScenario; bull: DCFScenario } }) {
    const base = scenarios.base; const pvSum = base.presentValues.reduce((a, b) => a + b, 0); const terminalPV = base.enterpriseValue - pvSum;
    return (
        <div className="card h-64">
            <h4 className="text-sm font-medium text-[var(--text-secondary)] mb-2">DCF Breakdown (Base)</h4>
            <div className="h-48">
                <Bar data={{ labels: ['PV Cash Flows', 'Terminal PV', 'Enterprise Value'], datasets: [{ label: 'Value', data: [pvSum / 1e12, terminalPV / 1e12, base.enterpriseValue / 1e12], backgroundColor: [colors.blue.border, colors.purple.border, colors.green.border], borderRadius: 4 }] }} options={{ ...baseOptions, plugins: { ...baseOptions.plugins, legend: { display: false } }, scales: { ...baseOptions.scales, y: { ...baseOptions.scales?.y, ticks: { callback: (v) => `$${v}T` } } } } as ChartOptions<'bar'>} />
            </div>
        </div>
    );
}

export function TerminalValueContributionChart({ scenarios }: { scenarios: { bear: DCFScenario; base: DCFScenario; bull: DCFScenario } }) {
    const calcTV = (s: DCFScenario) => { const pvSum = s.presentValues.reduce((a, b) => a + b, 0); return ((s.enterpriseValue - pvSum) / s.enterpriseValue) * 100; };
    return (
        <div className="card h-64">
            <h4 className="text-sm font-medium text-[var(--text-secondary)] mb-2">Terminal Value % of EV</h4>
            <div className="h-48">
                <Doughnut data={{ labels: ['Bear', 'Base', 'Bull'], datasets: [{ data: [calcTV(scenarios.bear), calcTV(scenarios.base), calcTV(scenarios.bull)], backgroundColor: [colors.red.border, colors.gray.border, colors.green.border], borderWidth: 0 }] }} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'right', labels: { color: '#71717a' } }, tooltip: { callbacks: { label: (ctx) => `${ctx.label}: ${ctx.parsed.toFixed(1)}%` } } } }} />
            </div>
        </div>
    );
}

export function ScenarioComparisonChart({ scenarios }: { scenarios: { bear: DCFScenario; base: DCFScenario; bull: DCFScenario } }) {
    return (
        <div className="card h-64">
            <h4 className="text-sm font-medium text-[var(--text-secondary)] mb-2">Scenario Inputs</h4>
            <div className="h-48">
                <Bar data={{ labels: ['Growth', 'WACC', 'Terminal', 'Margin'], datasets: [{ label: 'Bear', data: [scenarios.bear.inputs.revenueGrowthRate * 100, scenarios.bear.inputs.discountRate * 100, scenarios.bear.inputs.terminalGrowthRate * 100, scenarios.bear.inputs.fcfMargin * 100], backgroundColor: colors.red.border }, { label: 'Base', data: [scenarios.base.inputs.revenueGrowthRate * 100, scenarios.base.inputs.discountRate * 100, scenarios.base.inputs.terminalGrowthRate * 100, scenarios.base.inputs.fcfMargin * 100], backgroundColor: colors.gray.border }, { label: 'Bull', data: [scenarios.bull.inputs.revenueGrowthRate * 100, scenarios.bull.inputs.discountRate * 100, scenarios.bull.inputs.terminalGrowthRate * 100, scenarios.bull.inputs.fcfMargin * 100], backgroundColor: colors.green.border }] }} options={{ ...baseOptions, scales: { ...baseOptions.scales, y: { ...baseOptions.scales?.y, ticks: { callback: (v) => `${v}%` } } } } as ChartOptions<'bar'>} />
            </div>
        </div>
    );
}

export function ProjectedFCFChart({ scenarios }: { scenarios: { bear: DCFScenario; base: DCFScenario; bull: DCFScenario } }) {
    const currentYear = new Date().getFullYear(); const years = scenarios.base.projectedCashFlows.map((_, i) => (currentYear + i + 1).toString());
    return (
        <div className="card h-64">
            <h4 className="text-sm font-medium text-[var(--text-secondary)] mb-2">Projected FCF</h4>
            <div className="h-48">
                <Line data={{ labels: years, datasets: [{ label: 'Bear', data: scenarios.bear.projectedCashFlows.map(v => v / 1e9), borderColor: colors.red.main, tension: 0.4 }, { label: 'Base', data: scenarios.base.projectedCashFlows.map(v => v / 1e9), borderColor: colors.gray.main, tension: 0.4 }, { label: 'Bull', data: scenarios.bull.projectedCashFlows.map(v => v / 1e9), borderColor: colors.green.main, tension: 0.4 }] }} options={{ ...baseOptions, scales: { ...baseOptions.scales, y: { ...baseOptions.scales?.y, ticks: { callback: (v) => `$${v}B` } } } } as ChartOptions<'line'>} />
            </div>
        </div>
    );
}

export function PresentValueBreakdownChart({ scenarios }: { scenarios: { bear: DCFScenario; base: DCFScenario; bull: DCFScenario } }) {
    const currentYear = new Date().getFullYear(); const years = scenarios.base.presentValues.map((_, i) => (currentYear + i + 1).toString());
    return (
        <div className="card h-64">
            <h4 className="text-sm font-medium text-[var(--text-secondary)] mb-2">PV by Year (Base)</h4>
            <div className="h-48">
                <Bar data={{ labels: years, datasets: [{ label: 'PV', data: scenarios.base.presentValues.map(v => v / 1e9), backgroundColor: colors.purple.border, borderRadius: 4 }] }} options={{ ...baseOptions, plugins: { ...baseOptions.plugins, legend: { display: false } }, scales: { ...baseOptions.scales, y: { ...baseOptions.scales?.y, ticks: { callback: (v) => `$${v}B` } } } } as ChartOptions<'bar'>} />
            </div>
        </div>
    );
}

export function IntrinsicVsMarketChart({ scenarios, currentPrice = 0 }: { scenarios: { bear: DCFScenario; base: DCFScenario; bull: DCFScenario }; currentPrice?: number }) {
    return (
        <div className="card h-64">
            <h4 className="text-sm font-medium text-[var(--text-secondary)] mb-2">Intrinsic vs Market</h4>
            <div className="h-48">
                <Bar data={{ labels: ['Bear', 'Base', 'Bull', 'Market'], datasets: [{ label: 'Price', data: [scenarios.bear.intrinsicValuePerShare, scenarios.base.intrinsicValuePerShare, scenarios.bull.intrinsicValuePerShare, currentPrice], backgroundColor: [colors.red.border, colors.gray.border, colors.green.border, colors.blue.border], borderRadius: 4 }] }} options={{ ...baseOptions, plugins: { ...baseOptions.plugins, legend: { display: false } }, scales: { ...baseOptions.scales, y: { ...baseOptions.scales?.y, ticks: { callback: (v) => `$${v}` } } } } as ChartOptions<'bar'>} />
            </div>
        </div>
    );
}

export function RevenueToEVChart({ data, scenarios }: ChartProps) {
    if (!scenarios) return null; const lastRev = data[data.length - 1]?.revenue || 1;
    const multiples = [scenarios.bear.enterpriseValue / lastRev, scenarios.base.enterpriseValue / lastRev, scenarios.bull.enterpriseValue / lastRev];
    return (
        <div className="card h-64">
            <h4 className="text-sm font-medium text-[var(--text-secondary)] mb-2">EV/Revenue Multiple</h4>
            <div className="h-48">
                <Bar data={{ labels: ['Bear', 'Base', 'Bull'], datasets: [{ label: 'Multiple', data: multiples, backgroundColor: [colors.red.border, colors.gray.border, colors.green.border], borderRadius: 4 }] }} options={{ ...baseOptions, plugins: { ...baseOptions.plugins, legend: { display: false } }, scales: { ...baseOptions.scales, y: { ...baseOptions.scales?.y, ticks: { callback: (v) => `${v}x` } } } } as ChartOptions<'bar'>} />
            </div>
        </div>
    );
}

export function FCFYieldChart({ data, scenarios }: ChartProps) {
    if (!scenarios) return null; const lastFCF = data[data.length - 1]?.freeCashFlow || 1;
    const yields = [(lastFCF / scenarios.bear.enterpriseValue) * 100, (lastFCF / scenarios.base.enterpriseValue) * 100, (lastFCF / scenarios.bull.enterpriseValue) * 100];
    return (
        <div className="card h-64">
            <h4 className="text-sm font-medium text-[var(--text-secondary)] mb-2">FCF Yield</h4>
            <div className="h-48">
                <Bar data={{ labels: ['Bear', 'Base', 'Bull'], datasets: [{ label: 'Yield', data: yields, backgroundColor: [colors.red.border, colors.gray.border, colors.green.border], borderRadius: 4 }] }} options={{ ...baseOptions, plugins: { ...baseOptions.plugins, legend: { display: false } }, scales: { ...baseOptions.scales, y: { ...baseOptions.scales?.y, ticks: { callback: (v) => `${v}%` } } } } as ChartOptions<'bar'>} />
            </div>
        </div>
    );
}

export function RevenueIndexChart({ data }: ChartProps) {
    const baseRev = data[0]?.revenue || 1; const indexed = data.map(d => (d.revenue / baseRev) * 100);
    return (
        <div className="card h-64">
            <h4 className="text-sm font-medium text-[var(--text-secondary)] mb-2">Revenue Index (Base=100)</h4>
            <div className="h-48">
                <Line data={{ labels: data.map(d => d.year.toString()), datasets: [{ label: 'Index', data: indexed, borderColor: colors.blue.main, backgroundColor: colors.blue.bg, fill: true, tension: 0.4 }] }} options={{ ...baseOptions, plugins: { ...baseOptions.plugins, legend: { display: false } } } as ChartOptions<'line'>} />
            </div>
        </div>
    );
}

export function MovingAverageChart({ data }: ChartProps) {
    const ma3 = data.map((_, i) => i < 2 ? null : (data[i].revenue + data[i - 1].revenue + data[i - 2].revenue) / 3 / 1e9);
    return (
        <div className="card h-64">
            <h4 className="text-sm font-medium text-[var(--text-secondary)] mb-2">Revenue 3-Year MA</h4>
            <div className="h-48">
                <Line data={{ labels: data.map(d => d.year.toString()), datasets: [{ label: 'Revenue', data: data.map(d => d.revenue / 1e9), borderColor: colors.blue.main, tension: 0.4 }, { label: '3Y MA', data: ma3, borderColor: colors.orange.main, borderDash: [5, 5], tension: 0.4, pointRadius: 0 }] }} options={{ ...baseOptions, scales: { ...baseOptions.scales, y: { ...baseOptions.scales?.y, ticks: { callback: (v) => `$${v}B` } } } } as ChartOptions<'line'>} />
            </div>
        </div>
    );
}

export function ThreeStatementTrendChart({ data }: ChartProps) {
    return (
        <div className="card h-64">
            <h4 className="text-sm font-medium text-[var(--text-secondary)] mb-2">Revenue / NI / FCF</h4>
            <div className="h-48">
                <Line data={{ labels: data.map(d => d.year.toString()), datasets: [{ label: 'Revenue', data: data.map(d => d.revenue / 1e9), borderColor: colors.blue.main, tension: 0.4 }, { label: 'Net Income', data: data.map(d => d.netIncome / 1e9), borderColor: colors.green.main, tension: 0.4 }, { label: 'FCF', data: data.map(d => d.freeCashFlow / 1e9), borderColor: colors.cyan.main, tension: 0.4 }] }} options={{ ...baseOptions, scales: { ...baseOptions.scales, y: { ...baseOptions.scales?.y, ticks: { callback: (v) => `$${v}B` } } } } as ChartOptions<'line'>} />
            </div>
        </div>
    );
}

export function PerformanceRadarChart({ data }: ChartProps) {
    const last = data[data.length - 1]; const prev = data[data.length - 2]; if (!last || !prev) return null;
    const revGrowth = ((last.revenue - prev.revenue) / prev.revenue) * 100;
    const incGrowth = prev.netIncome !== 0 ? ((last.netIncome - prev.netIncome) / Math.abs(prev.netIncome)) * 100 : 0;
    const fcfGrowth = prev.freeCashFlow !== 0 ? ((last.freeCashFlow - prev.freeCashFlow) / Math.abs(prev.freeCashFlow)) * 100 : 0;
    const netMargin = (last.netIncome / last.revenue) * 100;
    const fcfMargin = (last.freeCashFlow / last.revenue) * 100;
    return (
        <div className="card h-64">
            <h4 className="text-sm font-medium text-[var(--text-secondary)] mb-2">Performance Radar</h4>
            <div className="h-48">
                <Radar data={{ labels: ['Rev Growth', 'Inc Growth', 'FCF Growth', 'Net Margin', 'FCF Margin'], datasets: [{ label: last.year.toString(), data: [revGrowth, incGrowth, fcfGrowth, netMargin, fcfMargin], borderColor: colors.blue.main, backgroundColor: colors.blue.bg }] }} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { r: { ticks: { display: false }, grid: { color: '#27272a' }, angleLines: { color: '#27272a' }, pointLabels: { color: '#71717a', font: { size: 9 } } } } }} />
            </div>
        </div>
    );
}

export function MarginStackChart({ data }: ChartProps) {
    return (
        <div className="card h-64">
            <h4 className="text-sm font-medium text-[var(--text-secondary)] mb-2">Margin Trends</h4>
            <div className="h-48">
                <Line data={{ labels: data.map(d => d.year.toString()), datasets: [{ label: 'Net Margin', data: data.map(d => (d.netIncome / d.revenue) * 100), borderColor: colors.green.main, backgroundColor: colors.green.bg, fill: true, tension: 0.4 }, { label: 'FCF Margin', data: data.map(d => (d.freeCashFlow / d.revenue) * 100), borderColor: colors.cyan.main, backgroundColor: colors.cyan.bg, fill: true, tension: 0.4 }] }} options={{ ...baseOptions, scales: { ...baseOptions.scales, y: { ...baseOptions.scales?.y, ticks: { callback: (v) => `${v}%` } } } } as ChartOptions<'line'>} />
            </div>
        </div>
    );
}

export function YearOverYearComparisonChart({ data }: ChartProps) {
    if (data.length < 2) return null; const current = data[data.length - 1]; const prev = data[data.length - 2];
    return (
        <div className="card h-64">
            <h4 className="text-sm font-medium text-[var(--text-secondary)] mb-2">YoY Comparison</h4>
            <div className="h-48">
                <Bar data={{ labels: ['Revenue', 'Net Income', 'FCF'], datasets: [{ label: prev.year.toString(), data: [prev.revenue / 1e9, prev.netIncome / 1e9, prev.freeCashFlow / 1e9], backgroundColor: colors.gray.border }, { label: current.year.toString(), data: [current.revenue / 1e9, current.netIncome / 1e9, current.freeCashFlow / 1e9], backgroundColor: colors.blue.border }] }} options={{ ...baseOptions, scales: { ...baseOptions.scales, y: { ...baseOptions.scales?.y, ticks: { callback: (v) => `$${v}B` } } } } as ChartOptions<'bar'>} />
            </div>
        </div>
    );
}

export function GrowthVolatilityChart({ data }: ChartProps) {
    const growthRates = data.slice(1).map((d, i) => ((d.revenue - data[i].revenue) / data[i].revenue) * 100);
    const avg = growthRates.reduce((a, b) => a + b, 0) / growthRates.length;
    return (
        <div className="card h-64">
            <h4 className="text-sm font-medium text-[var(--text-secondary)] mb-2">Growth Volatility</h4>
            <div className="h-48">
                <Line data={{ labels: data.slice(1).map(d => d.year.toString()), datasets: [{ label: 'Growth', data: growthRates, borderColor: colors.blue.main, backgroundColor: colors.blue.bg, fill: true, tension: 0.4 }, { label: 'Avg', data: data.slice(1).map(() => avg), borderColor: colors.orange.main, borderDash: [5, 5], pointRadius: 0 }] }} options={{ ...baseOptions, scales: { ...baseOptions.scales, y: { ...baseOptions.scales?.y, ticks: { callback: (v) => `${v}%` } } } } as ChartOptions<'line'>} />
            </div>
        </div>
    );
}

export function DCFAssumptionsRadarChart({ scenarios }: { scenarios: { bear: DCFScenario; base: DCFScenario; bull: DCFScenario } }) {
    return (
        <div className="card h-64">
            <h4 className="text-sm font-medium text-[var(--text-secondary)] mb-2">Assumptions Radar</h4>
            <div className="h-48">
                <Radar data={{ labels: ['Growth', 'WACC', 'Terminal', 'Margin', 'Years'], datasets: [{ label: 'Bear', data: [scenarios.bear.inputs.revenueGrowthRate * 100, scenarios.bear.inputs.discountRate * 100, scenarios.bear.inputs.terminalGrowthRate * 100, scenarios.bear.inputs.fcfMargin * 100, scenarios.bear.inputs.projectionYears], borderColor: colors.red.main, backgroundColor: colors.red.bg }, { label: 'Base', data: [scenarios.base.inputs.revenueGrowthRate * 100, scenarios.base.inputs.discountRate * 100, scenarios.base.inputs.terminalGrowthRate * 100, scenarios.base.inputs.fcfMargin * 100, scenarios.base.inputs.projectionYears], borderColor: colors.gray.main, backgroundColor: colors.gray.bg }, { label: 'Bull', data: [scenarios.bull.inputs.revenueGrowthRate * 100, scenarios.bull.inputs.discountRate * 100, scenarios.bull.inputs.terminalGrowthRate * 100, scenarios.bull.inputs.fcfMargin * 100, scenarios.bull.inputs.projectionYears], borderColor: colors.green.main, backgroundColor: colors.green.bg }] }} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'top', labels: { color: '#71717a', font: { size: 9 } } } }, scales: { r: { ticks: { display: false }, grid: { color: '#27272a' }, angleLines: { color: '#27272a' }, pointLabels: { color: '#71717a', font: { size: 9 } } } } }} />
            </div>
        </div>
    );
}

export function ImpliedMultiplesChart({ data, scenarios }: ChartProps) {
    if (!scenarios) return null; const lastYear = data[data.length - 1];
    const peBase = lastYear.netIncome > 0 ? scenarios.base.equityValue / lastYear.netIncome : 0;
    const evFcf = lastYear.freeCashFlow > 0 ? scenarios.base.enterpriseValue / lastYear.freeCashFlow : 0;
    const evRev = scenarios.base.enterpriseValue / lastYear.revenue;
    return (
        <div className="card h-64">
            <h4 className="text-sm font-medium text-[var(--text-secondary)] mb-2">Implied Multiples (Base)</h4>
            <div className="h-48">
                <Bar data={{ labels: ['P/E', 'EV/FCF', 'EV/Rev'], datasets: [{ label: 'Multiple', data: [peBase, evFcf, evRev], backgroundColor: [colors.blue.border, colors.green.border, colors.purple.border], borderRadius: 4 }] }} options={{ ...baseOptions, indexAxis: 'y', plugins: { ...baseOptions.plugins, legend: { display: false } }, scales: { ...baseOptions.scales, x: { ...baseOptions.scales?.x, ticks: { callback: (v) => `${v}x` } } } } as ChartOptions<'bar'>} />
            </div>
        </div>
    );
}
