# Auto-DCF

Institutional-grade Discounted Cash Flow valuation tool built with Next.js. Fetches real financial data from SEC EDGAR and performs DCF analysis with bear/base/bull scenarios.

## Features

- **Real Financial Data** - Fetches revenue, FCF, and balance sheet data from SEC EDGAR XBRL filings
- **Institutional DCF Model** - Multi-stage growth, CAPM-based WACC, mid-year convention, hybrid terminal value
- **Interactive Analysis** - Adjust assumptions and see valuations update in real-time
- **Three Scenarios** - Bear (25%), Base (50%), Bull (25%) probability-weighted expected value

## Methodology

| Component | Implementation |
|-----------|---------------|
| WACC | CAPM with size premium |
| Growth | Multi-stage (3 phases) |
| Terminal Value | Average of Gordon Growth + Exit Multiple |
| Discounting | Mid-year convention |
| Valuation | Probability-weighted expected value |

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## Tech Stack

- Next.js 15
- TypeScript
- Chart.js
- Tailwind CSS

## Data Source

All financial data is sourced from [SEC EDGAR](https://www.sec.gov/edgar/searchedgar/companysearch.html) public filings.

## Disclaimer

This tool is for educational purposes only. Not financial advice.
