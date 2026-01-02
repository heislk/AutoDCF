import { NextRequest, NextResponse } from 'next/server';

const SEC_BASE_URL = 'https://data.sec.gov';
const USER_AGENT = 'AutoDCF/1.0 (contact@autodcf.com)';

function formatCIK(cik: string): string {
    return cik.padStart(10, '0');
}

interface FactUnit {
    end: string;
    val: number;
    accn: string;
    fy: number;
    fp: string;
    form: string;
    filed: string;
    frame?: string;
    start?: string;
}

interface FactData {
    label: string;
    description: string;
    units: Record<string, FactUnit[]>;
}

interface CompanyFacts {
    cik: number;
    entityName: string;
    facts: {
        dei?: Record<string, FactData>;
        'us-gaap'?: Record<string, FactData>;
    };
}

function getAnnualValuesForConcept(facts: CompanyFacts, concept: string): Map<number, number> {
    const values = new Map<number, number>();
    const conceptData = facts.facts?.['us-gaap']?.[concept];
    if (!conceptData?.units) return values;
    const units = conceptData.units['USD'] || Object.values(conceptData.units)[0];
    if (!units) return values;
    const annualFilings = units.filter((u: FactUnit) => {
        const isAnnualForm = u.form === '10-K' || u.form === '10-K/A';
        const hasFiscalYear = u.fy && u.fy > 2000;
        const isFullYear = u.fp === 'FY' || (u.frame && /^CY\d{4}$/.test(u.frame));
        return isAnnualForm && hasFiscalYear && isFullYear;
    });
    for (const filing of annualFilings) {
        if (!values.has(filing.fy)) values.set(filing.fy, filing.val);
    }
    return values;
}

function getAnnualValues(facts: CompanyFacts, concepts: string[]): Map<number, number> {
    const combined = new Map<number, number>();
    for (const concept of concepts) {
        const values = getAnnualValuesForConcept(facts, concept);
        for (const [year, val] of values) {
            if (!combined.has(year)) combined.set(year, val);
        }
    }
    return combined;
}

function getSharesOutstanding(facts: CompanyFacts): Map<number, number> {
    const concepts = ['CommonStockSharesOutstanding', 'WeightedAverageNumberOfSharesOutstandingBasic', 'WeightedAverageNumberOfDilutedSharesOutstanding'];
    for (const concept of concepts) {
        const conceptData = facts.facts?.['us-gaap']?.[concept];
        if (conceptData?.units?.['shares']) {
            const units = conceptData.units['shares'];
            const result = new Map<number, number>();
            for (const filing of units.filter((u: FactUnit) => (u.form === '10-K' || u.form === '10-K/A') && u.fy && u.fp === 'FY')) {
                if (!result.has(filing.fy)) result.set(filing.fy, filing.val);
            }
            if (result.size > 0) return result;
        }
    }
    const deiConcept = facts.facts?.dei?.['EntityCommonStockSharesOutstanding'];
    if (deiConcept?.units) {
        const units = deiConcept.units['shares'] || Object.values(deiConcept.units)[0];
        if (units) {
            const result = new Map<number, number>();
            for (const filing of units.filter((u: FactUnit) => (u.form === '10-K' || u.form === '10-K/A') && u.fy)) {
                if (!result.has(filing.fy)) result.set(filing.fy, filing.val);
            }
            if (result.size > 0) return result;
        }
    }
    return new Map();
}

function getFreeCashFlow(facts: CompanyFacts): Map<number, number> {
    const ocfConcepts = ['NetCashProvidedByUsedInOperatingActivities', 'NetCashProvidedByUsedInOperatingActivitiesContinuingOperations'];
    const capexConcepts = ['PaymentsToAcquirePropertyPlantAndEquipment', 'PaymentsToAcquireProductiveAssets'];
    const operatingCashFlow = getAnnualValues(facts, ocfConcepts);
    const capitalExpenditures = getAnnualValues(facts, capexConcepts);
    const fcf = new Map<number, number>();
    for (const [year, ocf] of operatingCashFlow) {
        const capex = capitalExpenditures.get(year) || 0;
        fcf.set(year, ocf - Math.abs(capex));
    }
    return fcf;
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ cik: string }> }) {
    try {
        const { cik } = await params;
        const formattedCIK = formatCIK(cik);
        const submissionsResponse = await fetch(`${SEC_BASE_URL}/submissions/CIK${formattedCIK}.json`, { headers: { 'User-Agent': USER_AGENT } });
        if (!submissionsResponse.ok) return NextResponse.json({ error: 'Company not found' }, { status: 404 });
        const submissions = await submissionsResponse.json();
        const factsResponse = await fetch(`${SEC_BASE_URL}/api/xbrl/companyfacts/CIK${formattedCIK}.json`, { headers: { 'User-Agent': USER_AGENT } });
        if (!factsResponse.ok) return NextResponse.json({ error: 'Financial data not available' }, { status: 404 });
        const facts: CompanyFacts = await factsResponse.json();

        const revenueConcepts = ['RevenueFromContractWithCustomerExcludingAssessedTax', 'Revenues', 'SalesRevenueNet', 'SalesRevenueGoodsNet', 'SalesRevenueServicesNet', 'RevenueFromContractWithCustomerIncludingAssessedTax'];
        const netIncomeConcepts = ['NetIncomeLoss', 'ProfitLoss', 'NetIncomeLossAvailableToCommonStockholdersBasic'];
        const debtConcepts = ['LongTermDebt', 'LongTermDebtNoncurrent', 'LongTermDebtAndCapitalLeaseObligations'];
        const cashConcepts = ['CashAndCashEquivalentsAtCarryingValue', 'Cash', 'CashCashEquivalentsRestrictedCashAndRestrictedCashEquivalents'];

        const revenue = getAnnualValues(facts, revenueConcepts);
        const netIncome = getAnnualValues(facts, netIncomeConcepts);
        const fcf = getFreeCashFlow(facts);
        const shares = getSharesOutstanding(facts);
        const totalDebt = getAnnualValues(facts, debtConcepts);
        const cash = getAnnualValues(facts, cashConcepts);

        const allYears = new Set<number>(revenue.keys());
        const financialData = [];
        const sortedYears = Array.from(allYears).sort((a, b) => a - b);
        for (const year of sortedYears) {
            const revenueVal = revenue.get(year);
            if (!revenueVal) continue;
            financialData.push({
                year,
                revenue: revenueVal,
                netIncome: netIncome.get(year) || 0,
                freeCashFlow: fcf.get(year) || 0,
                sharesOutstanding: shares.get(year) || 0,
                totalDebt: totalDebt.get(year),
                cash: cash.get(year),
            });
        }

        return NextResponse.json({
            cik,
            name: submissions.name || facts.entityName,
            tickers: submissions.tickers || [],
            exchanges: submissions.exchanges || [],
            sicDescription: submissions.sicDescription || '',
            fiscalYearEnd: submissions.fiscalYearEnd || '',
            financialData: financialData.slice(-10),
        });
    } catch {
        return NextResponse.json({ error: 'Failed to fetch company data' }, { status: 500 });
    }
}
