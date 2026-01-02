import { NextRequest, NextResponse } from 'next/server';

interface TickerData {
    cik_str: string;
    ticker: string;
    title: string;
}

let tickerCache: TickerData[] | null = null;
let cacheTime = 0;
const CACHE_DURATION = 3600000;

async function getTickerData(): Promise<TickerData[]> {
    if (tickerCache && Date.now() - cacheTime < CACHE_DURATION) return tickerCache;
    const response = await fetch('https://www.sec.gov/files/company_tickers.json', {
        headers: { 'User-Agent': 'AutoDCF/1.0 (contact@autodcf.com)' },
    });
    if (!response.ok) throw new Error('Failed to fetch ticker data');
    const data = await response.json();
    tickerCache = Object.values(data) as TickerData[];
    cacheTime = Date.now();
    return tickerCache;
}

export async function GET(request: NextRequest) {
    try {
        const query = request.nextUrl.searchParams.get('q')?.toLowerCase() || '';
        if (query.length < 1) return NextResponse.json([]);
        const tickers = await getTickerData();
        const results = tickers
            .filter(t => t.ticker.toLowerCase().includes(query) || t.title.toLowerCase().includes(query))
            .slice(0, 10)
            .map(t => ({ cik: t.cik_str.toString(), ticker: t.ticker, name: t.title }));
        return NextResponse.json(results);
    } catch {
        return NextResponse.json({ error: 'Search failed' }, { status: 500 });
    }
}
