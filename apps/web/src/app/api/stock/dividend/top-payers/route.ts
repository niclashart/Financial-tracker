import { NextResponse } from 'next/server';
import YahooFinance from 'yahoo-finance2';
import { HIGH_YIELD_TICKERS } from '@/lib/dividend-universe';

const yahooFinance = new YahooFinance();

export const dynamic = 'force-dynamic';

function normalizeSummaryDividendYield(value: unknown) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    return null;
  }

  return value > 1 ? value : value * 100;
}

function calculateDividendYield(dividendRate: unknown, price: unknown, fallbackYield: unknown) {
  if (
    typeof dividendRate === 'number' &&
    Number.isFinite(dividendRate) &&
    dividendRate > 0 &&
    typeof price === 'number' &&
    Number.isFinite(price) &&
    price > 0
  ) {
    return (dividendRate / price) * 100;
  }

  return normalizeSummaryDividendYield(fallbackYield);
}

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
    // Fetch dividend summary and price data for all tickers in parallel.
    const results = await Promise.allSettled(
      HIGH_YIELD_TICKERS.map(async (ticker) => {
        const [quote, summary] = await Promise.all([
          yahooFinance.quote(ticker, {}, { validateResult: false }),
          yahooFinance.quoteSummary(ticker, {
            modules: ['summaryDetail'],
          }),
        ]);

        return { quote, summary };
      }),
    );

    // Process results and extract dividend data
    const payers: TopPayer[] = results
      .map((result, index) => {
        if (result.status !== 'fulfilled') {
          return null;
        }

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const q = result.value.quote as any;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const summary = result.value.summary as any;
        const price = q?.regularMarketPrice ?? 0;
        const dividendRate = summary?.summaryDetail?.dividendRate ?? null;

        if (!q) {
          return null;
        }

        return {
          ticker: HIGH_YIELD_TICKERS[index],
          name: q.shortName ?? q.longName ?? HIGH_YIELD_TICKERS[index],
          price,
          dividendRate,
          dividendYield: calculateDividendYield(
            dividendRate,
            price,
            summary?.summaryDetail?.dividendYield,
          ),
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

    return NextResponse.json(payers, {
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch (error) {
    console.error('Error fetching top dividend payers:', error);
    return NextResponse.json([], {
      status: 200,
      headers: { 'Cache-Control': 'no-store' },
    });
  }
}
