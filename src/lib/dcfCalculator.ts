import { FinancialData, DCFInputs, DCFScenario, DCFResult } from '@/types';

function calculateCAGR(data: FinancialData[], metric: 'revenue' | 'freeCashFlow'): number {
    if (data.length < 2) return 0.05;
    const validData = data.filter(d => d[metric] > 0);
    if (validData.length < 2) return 0.05;
    const first = validData[0][metric];
    const last = validData[validData.length - 1][metric];
    const years = validData.length - 1;
    if (first <= 0 || last <= 0) return 0.05;
    const cagr = Math.pow(last / first, 1 / years) - 1;
    return Math.max(-0.10, Math.min(0.30, cagr));
}

function calculateMedian(arr: number[]): number {
    if (arr.length === 0) return 0;
    const sorted = [...arr].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function calculateStandardDeviation(arr: number[]): number {
    if (arr.length < 2) return 0;
    const mean = arr.reduce((a, b) => a + b, 0) / arr.length;
    const variance = arr.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / (arr.length - 1);
    return Math.sqrt(variance);
}

function calculateFCFMargin(data: FinancialData[]): { mean: number; median: number; stdDev: number } {
    const margins = data
        .filter(d => d.revenue > 0 && d.freeCashFlow !== 0)
        .map(d => d.freeCashFlow / d.revenue);
    if (margins.length === 0) return { mean: 0.15, median: 0.15, stdDev: 0.05 };
    const mean = margins.reduce((a, b) => a + b, 0) / margins.length;
    const median = calculateMedian(margins);
    const stdDev = calculateStandardDeviation(margins);
    return {
        mean: Math.max(0.01, Math.min(0.40, mean)),
        median: Math.max(0.01, Math.min(0.40, median)),
        stdDev: Math.max(0.01, stdDev),
    };
}

interface WACCInputs {
    riskFreeRate: number;
    equityRiskPremium: number;
    beta: number;
    sizePremium: number;
    costOfDebt: number;
    taxRate: number;
    debtToEquity: number;
}

function estimateWACC(marketCap: number): WACCInputs {
    const riskFreeRate = 0.04;
    const equityRiskPremium = 0.055;
    let sizePremium = 0;
    if (marketCap < 2e9) sizePremium = 0.04;
    else if (marketCap < 10e9) sizePremium = 0.025;
    else if (marketCap < 50e9) sizePremium = 0.015;
    const costOfDebt = riskFreeRate + 0.02;
    const taxRate = 0.21;
    const debtToEquity = 0.3;
    return { riskFreeRate, equityRiskPremium, beta: 1.0, sizePremium, costOfDebt, taxRate, debtToEquity };
}

function calculateWACC(inputs: WACCInputs): number {
    const { riskFreeRate, equityRiskPremium, beta, sizePremium, costOfDebt, taxRate, debtToEquity } = inputs;
    const costOfEquity = riskFreeRate + (beta * equityRiskPremium) + sizePremium;
    const afterTaxCostOfDebt = costOfDebt * (1 - taxRate);
    const weightEquity = 1 / (1 + debtToEquity);
    const weightDebt = debtToEquity / (1 + debtToEquity);
    const wacc = (weightEquity * costOfEquity) + (weightDebt * afterTaxCostOfDebt);
    return Math.max(0.06, Math.min(0.15, wacc));
}

interface GrowthProfile {
    stage1Growth: number;
    stage2Growth: number;
    stage3Growth: number;
    terminalGrowth: number;
}

function createGrowthProfile(historicalCAGR: number, scenario: 'bear' | 'base' | 'bull'): GrowthProfile {
    const baseGrowth = Math.max(0.02, Math.min(0.30, historicalCAGR));
    const profiles: Record<string, GrowthProfile> = {
        bear: { stage1Growth: Math.max(0.01, baseGrowth * 0.6), stage2Growth: Math.max(0.005, baseGrowth * 0.3), stage3Growth: 0.02, terminalGrowth: 0.02 },
        base: { stage1Growth: baseGrowth * 0.85, stage2Growth: baseGrowth * 0.5, stage3Growth: 0.03, terminalGrowth: 0.025 },
        bull: { stage1Growth: Math.min(0.35, baseGrowth * 1.1), stage2Growth: baseGrowth * 0.7, stage3Growth: 0.04, terminalGrowth: 0.03 },
    };
    return profiles[scenario];
}

function getYearlyGrowthRate(year: number, profile: GrowthProfile): number {
    if (year <= 3) return profile.stage1Growth;
    if (year <= 7) {
        const progress = (year - 3) / 4;
        return profile.stage1Growth * (1 - progress) + profile.stage3Growth * progress;
    }
    return profile.stage3Growth;
}

function calculateInstitutionalDCF(
    name: 'Bear' | 'Base' | 'Bull',
    inputs: DCFInputs,
    lastFCF: number,
    lastRevenue: number,
    sharesOutstanding: number,
    totalDebt: number,
    cash: number,
    historicalCAGR: number
): DCFScenario {
    const { terminalGrowthRate, discountRate, fcfMargin, projectionYears } = inputs;
    const scenario = name.toLowerCase() as 'bear' | 'base' | 'bull';
    const growthProfile = createGrowthProfile(historicalCAGR, scenario);
    growthProfile.terminalGrowth = terminalGrowthRate;
    const actualMargin = lastRevenue > 0 ? lastFCF / lastRevenue : fcfMargin;
    const midYearAdjustment = 0.5;

    const projectedCashFlows: number[] = [];
    const presentValues: number[] = [];
    let currentRevenue = lastRevenue;

    for (let year = 1; year <= projectionYears; year++) {
        const growthRate = getYearlyGrowthRate(year, growthProfile);
        currentRevenue = currentRevenue * (1 + growthRate);
        const marginBlend = Math.min(year / 5, 1);
        const yearMargin = actualMargin * (1 - marginBlend) + fcfMargin * marginBlend;
        const fcf = currentRevenue * yearMargin;
        projectedCashFlows.push(fcf);
        const discountFactor = Math.pow(1 + discountRate, year - midYearAdjustment);
        presentValues.push(fcf / discountFactor);
    }

    const terminalFCF = projectedCashFlows[projectionYears - 1] * (1 + terminalGrowthRate);
    const gordonGrowthTV = terminalFCF / (discountRate - terminalGrowthRate);
    const exitMultiple = scenario === 'bear' ? 12 : scenario === 'base' ? 15 : 18;
    const exitMultipleTV = projectedCashFlows[projectionYears - 1] * exitMultiple;
    const terminalValue = (gordonGrowthTV + exitMultipleTV) / 2;
    const terminalPV = terminalValue / Math.pow(1 + discountRate, projectionYears - midYearAdjustment);
    const sumOfPVs = presentValues.reduce((sum, pv) => sum + pv, 0);
    const enterpriseValue = sumOfPVs + terminalPV;
    const netDebt = totalDebt - cash;
    const equityValue = enterpriseValue - netDebt;
    const intrinsicValuePerShare = sharesOutstanding > 0 ? equityValue / sharesOutstanding : 0;

    return { name, inputs, projectedCashFlows, terminalValue, presentValues, enterpriseValue, equityValue, intrinsicValuePerShare };
}

function getScenarioInputs(
    scenario: 'bear' | 'base' | 'bull',
    historicalGrowth: number,
    marginStats: { mean: number; median: number; stdDev: number },
    estimatedWACC: number
): DCFInputs {
    const { median: historicalMargin, stdDev: marginVolatility } = marginStats;
    switch (scenario) {
        case 'bear':
            return {
                revenueGrowthRate: Math.max(0.01, historicalGrowth * 0.6),
                terminalGrowthRate: 0.02,
                discountRate: Math.min(0.14, estimatedWACC + 0.02),
                fcfMargin: Math.max(0.05, historicalMargin - marginVolatility),
                projectionYears: 10,
            };
        case 'bull':
            return {
                revenueGrowthRate: Math.min(0.30, historicalGrowth * 1.15),
                terminalGrowthRate: 0.03,
                discountRate: Math.max(0.06, estimatedWACC - 0.01),
                fcfMargin: Math.min(0.40, historicalMargin + marginVolatility * 0.5),
                projectionYears: 10,
            };
        default:
            return {
                revenueGrowthRate: historicalGrowth,
                terminalGrowthRate: 0.025,
                discountRate: estimatedWACC,
                fcfMargin: historicalMargin,
                projectionYears: 10,
            };
    }
}

export function calculateDCF(
    companyName: string,
    ticker: string,
    cik: string,
    financialData: FinancialData[],
    currentPrice?: number
): DCFResult | null {
    if (financialData.length < 2) return null;

    const recentData = financialData.slice(-5);
    const allData = financialData;
    const lastYear = recentData[recentData.length - 1];
    const historicalGrowth = calculateCAGR(allData, 'revenue');
    const marginStats = calculateFCFMargin(recentData);

    let sharesOutstanding = lastYear.sharesOutstanding;
    for (let i = recentData.length - 1; i >= 0 && !sharesOutstanding; i--) {
        sharesOutstanding = recentData[i].sharesOutstanding;
    }
    if (!sharesOutstanding) sharesOutstanding = 1e9;

    const estimatedMarketCap = currentPrice ? currentPrice * sharesOutstanding : lastYear.netIncome * 20;
    const waccInputs = estimateWACC(estimatedMarketCap);
    const estimatedWACC = calculateWACC(waccInputs);
    const totalDebt = lastYear.totalDebt || 0;
    const cash = lastYear.cash || 0;

    const bearInputs = getScenarioInputs('bear', historicalGrowth, marginStats, estimatedWACC);
    const baseInputs = getScenarioInputs('base', historicalGrowth, marginStats, estimatedWACC);
    const bullInputs = getScenarioInputs('bull', historicalGrowth, marginStats, estimatedWACC);

    return {
        companyName,
        ticker,
        cik,
        currentPrice,
        sharesOutstanding,
        historicalData: recentData,
        scenarios: {
            bear: calculateInstitutionalDCF('Bear', bearInputs, lastYear.freeCashFlow, lastYear.revenue, sharesOutstanding, totalDebt, cash, historicalGrowth),
            base: calculateInstitutionalDCF('Base', baseInputs, lastYear.freeCashFlow, lastYear.revenue, sharesOutstanding, totalDebt, cash, historicalGrowth),
            bull: calculateInstitutionalDCF('Bull', bullInputs, lastYear.freeCashFlow, lastYear.revenue, sharesOutstanding, totalDebt, cash, historicalGrowth),
        },
    };
}

export function formatCurrency(value: number): string {
    if (Math.abs(value) >= 1e12) return `$${(value / 1e12).toFixed(2)}T`;
    if (Math.abs(value) >= 1e9) return `$${(value / 1e9).toFixed(2)}B`;
    if (Math.abs(value) >= 1e6) return `$${(value / 1e6).toFixed(2)}M`;
    if (Math.abs(value) >= 1e3) return `$${(value / 1e3).toFixed(2)}K`;
    return `$${value.toFixed(2)}`;
}

export function formatPercentage(value: number): string {
    return `${(value * 100).toFixed(1)}%`;
}

export function formatNumber(value: number): string {
    if (Math.abs(value) >= 1e12) return `${(value / 1e12).toFixed(2)}T`;
    if (Math.abs(value) >= 1e9) return `${(value / 1e9).toFixed(2)}B`;
    if (Math.abs(value) >= 1e6) return `${(value / 1e6).toFixed(2)}M`;
    if (Math.abs(value) >= 1e3) return `${(value / 1e3).toFixed(2)}K`;
    return value.toFixed(2);
}
