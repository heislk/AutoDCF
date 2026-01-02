'use client';

import { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { use } from 'react';
import { FinancialData, DCFResult, DCFInputs } from '@/types';
import { calculateDCF } from '@/lib/dcfCalculator';
import DCFSummary from '@/components/DCFSummary';
import DCFInputControls from '@/components/DCFInputControls';
import ValuationTable from '@/components/ValuationTable';
import { RevenueChart, EarningsChart, FCFChart, GrowthMarginsChart } from '@/components/FinancialCharts';
import {
    GrossProfitMarginChart, FCFMarginChart, OperatingLeverageChart, RevenueGrowthYoYChart,
    EarningsGrowthYoYChart, FCFGrowthYoYChart, CAGRComparisonChart, CashFlowCompositionChart,
    FCFConversionChart, CumulativeFCFChart, DCFWaterfallChart, TerminalValueContributionChart,
    ScenarioComparisonChart, ProjectedFCFChart, PresentValueBreakdownChart, IntrinsicVsMarketChart,
    RevenueToEVChart, FCFYieldChart, RevenueIndexChart, MovingAverageChart, ThreeStatementTrendChart,
    PerformanceRadarChart, MarginStackChart, YearOverYearComparisonChart, GrowthVolatilityChart,
    DCFAssumptionsRadarChart, ImpliedMultiplesChart
} from '@/components/AdvancedCharts';

interface CompanyData {
    cik: string;
    name: string;
    tickers: string[];
    exchanges: string[];
    sicDescription: string;
    fiscalYearEnd: string;
    financialData: FinancialData[];
}

function recalculateDCF(
    companyName: string,
    ticker: string,
    cik: string,
    financialData: FinancialData[],
    customInputs: { bear: DCFInputs; base: DCFInputs; bull: DCFInputs }
): DCFResult | null {
    if (financialData.length < 2) return null;
    const recentData = financialData.slice(-5);
    const lastYear = recentData[recentData.length - 1];
    let sharesOutstanding = lastYear.sharesOutstanding;
    for (let i = recentData.length - 1; i >= 0 && !sharesOutstanding; i--) {
        sharesOutstanding = recentData[i].sharesOutstanding;
    }
    if (!sharesOutstanding) sharesOutstanding = 1e9;
    const totalDebt = lastYear.totalDebt || 0;
    const cash = lastYear.cash || 0;
    const netDebt = totalDebt - cash;

    const calculateScenario = (name: 'Bear' | 'Base' | 'Bull', inputs: DCFInputs) => {
        const { revenueGrowthRate, terminalGrowthRate, discountRate, fcfMargin, projectionYears } = inputs;
        const projectedCashFlows: number[] = [];
        let currentRevenue = lastYear.revenue;
        const actualMargin = lastYear.revenue > 0 ? lastYear.freeCashFlow / lastYear.revenue : fcfMargin;
        const midYearAdj = 0.5;
        for (let year = 1; year <= projectionYears; year++) {
            const fadeProgress = Math.min(year / projectionYears, 1);
            const effectiveGrowth = revenueGrowthRate * (1 - fadeProgress * 0.5) + terminalGrowthRate * (fadeProgress * 0.5);
            currentRevenue = currentRevenue * (1 + effectiveGrowth);
            const blendFactor = Math.min(year / 5, 1);
            const yearMargin = actualMargin * (1 - blendFactor) + fcfMargin * blendFactor;
            projectedCashFlows.push(currentRevenue * yearMargin);
        }
        const terminalFCF = projectedCashFlows[projectedCashFlows.length - 1] * (1 + terminalGrowthRate);
        const gordonGrowthTV = terminalFCF / (discountRate - terminalGrowthRate);
        const exitMultiple = name === 'Bear' ? 12 : name === 'Base' ? 15 : 18;
        const exitMultipleTV = projectedCashFlows[projectedCashFlows.length - 1] * exitMultiple;
        const terminalValue = (gordonGrowthTV + exitMultipleTV) / 2;
        const presentValues = projectedCashFlows.map((cf, i) => cf / Math.pow(1 + discountRate, i + 1 - midYearAdj));
        const terminalPV = terminalValue / Math.pow(1 + discountRate, projectionYears - midYearAdj);
        const enterpriseValue = presentValues.reduce((a, b) => a + b, 0) + terminalPV;
        const equityValue = enterpriseValue - netDebt;
        const intrinsicValuePerShare = equityValue / sharesOutstanding;
        return { name, inputs, projectedCashFlows, terminalValue, presentValues, enterpriseValue, equityValue, intrinsicValuePerShare };
    };

    return {
        companyName, ticker, cik, sharesOutstanding, historicalData: recentData,
        scenarios: {
            bear: calculateScenario('Bear', customInputs.bear),
            base: calculateScenario('Base', customInputs.base),
            bull: calculateScenario('Bull', customInputs.bull),
        },
    };
}

export default function CompanyPage({ params }: { params: Promise<{ cik: string }> }) {
    const resolvedParams = use(params);
    const searchParams = useSearchParams();
    const ticker = searchParams.get('ticker') || '';
    const [companyData, setCompanyData] = useState<CompanyData | null>(null);
    const [dcfResult, setDcfResult] = useState<DCFResult | null>(null);
    const [customInputs, setCustomInputs] = useState<{ bear: DCFInputs; base: DCFInputs; bull: DCFInputs } | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [activeTab, setActiveTab] = useState('valuation');

    useEffect(() => {
        async function fetchData() {
            try {
                setLoading(true);
                setError(null);
                let cik = resolvedParams.cik;
                if (!/^\d+$/.test(cik)) {
                    const searchResponse = await fetch(`/api/search?q=${encodeURIComponent(cik)}`);
                    const searchResults = await searchResponse.json();
                    if (searchResults.length > 0) {
                        const exactMatch = searchResults.find((r: { ticker: string }) => r.ticker.toLowerCase() === cik.toLowerCase());
                        cik = exactMatch?.cik || searchResults[0].cik;
                    } else {
                        throw new Error('Company not found');
                    }
                }
                const response = await fetch(`/api/company/${cik}`);
                if (!response.ok) throw new Error('Failed to fetch company data');
                const data: CompanyData = await response.json();
                setCompanyData(data);
                if (data.financialData.length >= 2) {
                    const result = calculateDCF(data.name, data.tickers[0] || ticker, data.cik, data.financialData);
                    setDcfResult(result);
                    if (result) {
                        setCustomInputs({
                            bear: result.scenarios.bear.inputs,
                            base: result.scenarios.base.inputs,
                            bull: result.scenarios.bull.inputs,
                        });
                    }
                }
            } catch (err) {
                setError(err instanceof Error ? err.message : 'An error occurred');
            } finally {
                setLoading(false);
            }
        }
        fetchData();
    }, [resolvedParams.cik, ticker]);

    const handleInputsChange = useCallback((allInputs: { bear: DCFInputs; base: DCFInputs; bull: DCFInputs }) => {
        if (!companyData) return;
        setCustomInputs(allInputs);
        const newResult = recalculateDCF(companyData.name, companyData.tickers[0] || ticker, companyData.cik, companyData.financialData, allInputs);
        if (newResult) setDcfResult(newResult);
    }, [companyData, ticker]);

    if (loading) {
        return (
            <main className="min-h-screen flex items-center justify-center bg-[var(--bg-primary)]">
                <div className="spinner" />
            </main>
        );
    }

    if (error || !companyData) {
        return (
            <main className="min-h-screen flex items-center justify-center bg-[var(--bg-primary)] px-4">
                <div className="card text-center max-w-sm">
                    <p className="text-[var(--text-secondary)] mb-4">{error || 'Company not found'}</p>
                    <Link href="/" className="btn btn-primary">Back</Link>
                </div>
            </main>
        );
    }

    const tabs = [
        { id: 'valuation', label: 'Valuation' },
        { id: 'profitability', label: 'Profitability' },
        { id: 'growth', label: 'Growth' },
        { id: 'cashflow', label: 'Cash Flow' },
        { id: 'projections', label: 'Projections' },
        { id: 'multiples', label: 'Multiples' },
        { id: 'trends', label: 'Trends' },
        { id: 'data', label: 'Data' },
    ];

    return (
        <main className="min-h-screen bg-[var(--bg-primary)]">
            <div className="max-w-7xl mx-auto px-6 py-8">
                <header className="flex items-center gap-4 mb-8">
                    <Link href="/" className="text-[var(--text-tertiary)] hover:text-[var(--text-secondary)]">←</Link>
                    <div className="flex-1">
                        <div className="flex items-center gap-3">
                            <h1 className="text-2xl font-bold text-[var(--text-primary)]">{companyData.name}</h1>
                            {companyData.tickers[0] && <span className="badge badge-blue">{companyData.tickers[0]}</span>}
                        </div>
                        <p className="text-sm text-[var(--text-tertiary)] mt-1">{companyData.sicDescription}</p>
                    </div>
                </header>

                <nav className="flex gap-1 mb-6 overflow-x-auto pb-2">
                    {tabs.map(({ id, label }) => (
                        <button key={id} onClick={() => setActiveTab(id)} className={`nav-tab whitespace-nowrap ${activeTab === id ? 'active' : ''}`}>
                            {label}
                        </button>
                    ))}
                </nav>

                {activeTab === 'valuation' && dcfResult && customInputs && (
                    <div className="fade-in space-y-6">
                        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                            <div className="lg:col-span-3"><DCFSummary scenarios={dcfResult.scenarios} currentPrice={dcfResult.currentPrice} /></div>
                            <div><DCFInputControls initialInputs={customInputs} onInputsChange={handleInputsChange} /></div>
                        </div>
                        <ValuationTable scenarios={dcfResult.scenarios} historicalData={companyData.financialData} />
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                            <RevenueChart historicalData={companyData.financialData} scenarios={dcfResult.scenarios} />
                            <FCFChart historicalData={companyData.financialData} scenarios={dcfResult.scenarios} />
                        </div>
                    </div>
                )}

                {activeTab === 'profitability' && (
                    <div className="fade-in grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        <GrossProfitMarginChart data={companyData.financialData} />
                        <FCFMarginChart data={companyData.financialData} />
                        <OperatingLeverageChart data={companyData.financialData} />
                        <MarginStackChart data={companyData.financialData} />
                        <PerformanceRadarChart data={companyData.financialData} />
                        <EarningsChart historicalData={companyData.financialData} />
                    </div>
                )}

                {activeTab === 'growth' && (
                    <div className="fade-in grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        <RevenueGrowthYoYChart data={companyData.financialData} />
                        <EarningsGrowthYoYChart data={companyData.financialData} />
                        <FCFGrowthYoYChart data={companyData.financialData} />
                        <CAGRComparisonChart data={companyData.financialData} />
                        <GrowthVolatilityChart data={companyData.financialData} />
                        <GrowthMarginsChart historicalData={companyData.financialData} />
                    </div>
                )}

                {activeTab === 'cashflow' && (
                    <div className="fade-in grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        <CashFlowCompositionChart data={companyData.financialData} />
                        <FCFConversionChart data={companyData.financialData} />
                        <CumulativeFCFChart data={companyData.financialData} />
                        <ThreeStatementTrendChart data={companyData.financialData} />
                        <YearOverYearComparisonChart data={companyData.financialData} />
                    </div>
                )}

                {activeTab === 'projections' && dcfResult && (
                    <div className="fade-in grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        <ProjectedFCFChart scenarios={dcfResult.scenarios} />
                        <PresentValueBreakdownChart scenarios={dcfResult.scenarios} />
                        <DCFWaterfallChart scenarios={dcfResult.scenarios} />
                        <TerminalValueContributionChart scenarios={dcfResult.scenarios} />
                        <ScenarioComparisonChart scenarios={dcfResult.scenarios} />
                        <DCFAssumptionsRadarChart scenarios={dcfResult.scenarios} />
                        <IntrinsicVsMarketChart scenarios={dcfResult.scenarios} currentPrice={dcfResult.currentPrice || 0} />
                    </div>
                )}

                {activeTab === 'multiples' && dcfResult && (
                    <div className="fade-in grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        <RevenueToEVChart data={companyData.financialData} scenarios={dcfResult.scenarios} />
                        <FCFYieldChart data={companyData.financialData} scenarios={dcfResult.scenarios} />
                        <ImpliedMultiplesChart data={companyData.financialData} scenarios={dcfResult.scenarios} />
                        <IntrinsicVsMarketChart scenarios={dcfResult.scenarios} currentPrice={dcfResult.currentPrice || 0} />
                    </div>
                )}

                {activeTab === 'trends' && (
                    <div className="fade-in grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        <RevenueIndexChart data={companyData.financialData} />
                        <MovingAverageChart data={companyData.financialData} />
                        <ThreeStatementTrendChart data={companyData.financialData} />
                        <RevenueChart historicalData={companyData.financialData} scenarios={dcfResult?.scenarios} />
                    </div>
                )}

                {activeTab === 'data' && (
                    <div className="fade-in card overflow-x-auto">
                        <table className="table">
                            <thead>
                                <tr>
                                    <th>Year</th>
                                    <th className="text-right">Revenue</th>
                                    <th className="text-right">Net Income</th>
                                    <th className="text-right">FCF</th>
                                    <th className="text-right">FCF Margin</th>
                                </tr>
                            </thead>
                            <tbody>
                                {companyData.financialData.slice().reverse().map((d) => (
                                    <tr key={d.year}>
                                        <td className="text-[var(--text-primary)]">{d.year}</td>
                                        <td className="text-right">${(d.revenue / 1e9).toFixed(2)}B</td>
                                        <td className={`text-right ${d.netIncome >= 0 ? 'positive' : 'negative'}`}>${(d.netIncome / 1e9).toFixed(2)}B</td>
                                        <td className={`text-right ${d.freeCashFlow >= 0 ? 'positive' : 'negative'}`}>${(d.freeCashFlow / 1e9).toFixed(2)}B</td>
                                        <td className="text-right text-[var(--text-secondary)]">{((d.freeCashFlow / d.revenue) * 100).toFixed(1)}%</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                <footer className="mt-12 pt-6 border-t border-[var(--border-subtle)] text-center">
                    <p className="text-xs text-[var(--text-tertiary)]">Data from SEC EDGAR · Not financial advice</p>
                </footer>
            </div>
        </main>
    );
}
