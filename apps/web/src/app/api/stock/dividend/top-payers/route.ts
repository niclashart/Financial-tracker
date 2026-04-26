import { NextResponse } from 'next/server';
import YahooFinance from 'yahoo-finance2';

const yahooFinance = new YahooFinance();

// Hardcoded list of known high-yield dividend stocks
const HIGH_YIELD_TICKERS = [
  'ARCC', 'AGNC', 'NLY', 'HTGC', 'MAIN', 'EPR',
  'O', 'STAG', 'LTC', 'NNN', 'EPD', 'MPLX',
  'ET', 'PBA', 'MO', 'T', 'VZ', 'ABBV',
  'KO', 'PEP', 'CVX', 'XOM', 'PFE', 'MRK',
  'GILD', 'AMGN', 'BMY', 'CL', 'KMB', 'GIS',
];

interface TopPayer {
  ticker: string;
  name: string;
  price: number;
  dividendRate: number | null;
  dividendYield: number | null;
  marketCap: number | null;
}

export async function GET() {
  try {
    // Fetch quotes for all tickers in parallel
    const results = await Promise.allSettled(
      HIGH_YIELD_TICKERS.map((ticker) =>
        yahooFinance.quote(ticker, {}, { validateResult: false }),
      ),
    );

    // Process results and extract dividend data
    const payers: TopPayer[] = results
      .map((result, index) => {
        if (result.status !== 'fulfilled') {
          return null;
        }

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const q = result.value as any;
        if (!q) {
          return null;
        }

        return {
          ticker: HIGH_YIELD_TICKERS[index],
          name: q.shortName ?? q.longName ?? HIGH_YIELD_TICKERS[index],
          price: q.regularMarketPrice ?? 0,
          dividendRate: q.dividendRate ?? null,
          dividendYield: q.dividendYield ? q.dividendYield * 100 : null,
          marketCap: q.marketCap ?? null,
        } as TopPayer;
      })
      .filter((p): p is TopPayer => p !== null)
      .sort((a, b) => {
        // Sort by dividend yield descending
        const aYield = a.dividendYield ?? 0;
        const bYield = b.dividendYield ?? 0;
        return bYield - aYield;
      });

    return NextResponse.json(payers);
  } catch (error) {
    console.error('Error fetching top dividend payers:', error);
    return NextResponse.json([], { status: 200 });
  }
}
