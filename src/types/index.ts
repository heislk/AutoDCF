export interface CompanySubmissions {
    cik: string;
    entityType: string;
    sic: string;
    sicDescription: string;
    name: string;
    tickers: string[];
    exchanges: string[];
    ein: string;
    description: string;
    website: string;
    category: string;
    fiscalYearEnd: string;
    stateOfIncorporation: string;
    filings: {
        recent: FilingInfo;
        files: Array<{ name: string; filingCount: number; filingFrom: string; filingTo: string }>;
    };
}

export interface FilingInfo {
    accessionNumber: string[];
    filingDate: string[];
    reportDate: string[];
    acceptanceDateTime: string[];
    act: string[];
    form: string[];
    fileNumber: string[];
    filmNumber: string[];
    items: string[];
    size: number[];
    isXBRL: number[];
    isInlineXBRL: number[];
    primaryDocument: string[];
    primaryDocDescription: string[];
}

export interface CompanyFacts {
    cik: number;
    entityName: string;
    facts: {
        dei?: Record<string, FactData>;
        'us-gaap'?: Record<string, FactData>;
    };
}

export interface FactData {
    label: string;
    description: string;
    units: Record<string, FactUnit[]>;
}

export interface FactUnit {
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

export interface FinancialData {
    year: number;
    revenue: number;
    netIncome: number;
    freeCashFlow: number;
    totalAssets?: number;
    totalDebt?: number;
    cash?: number;
    sharesOutstanding: number;
}

export interface DCFInputs {
    revenueGrowthRate: number;
    terminalGrowthRate: number;
    discountRate: number;
    fcfMargin: number;
    projectionYears: number;
}

export interface DCFScenario {
    name: 'Bear' | 'Base' | 'Bull';
    inputs: DCFInputs;
    projectedCashFlows: number[];
    terminalValue: number;
    presentValues: number[];
    enterpriseValue: number;
    equityValue: number;
    intrinsicValuePerShare: number;
}

export interface DCFResult {
    companyName: string;
    ticker: string;
    cik: string;
    currentPrice?: number;
    sharesOutstanding: number;
    historicalData: FinancialData[];
    scenarios: {
        bear: DCFScenario;
        base: DCFScenario;
        bull: DCFScenario;
    };
}

export interface CompanySearchResult {
    cik: string;
    name: string;
    ticker: string;
}
