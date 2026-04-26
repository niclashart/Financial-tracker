import { NextResponse } from 'next/server';
import YahooFinance from 'yahoo-finance2';
import aristocratsData from '../../../../../../../../data/dividend-aristocrats.json';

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

interface Aristocrat {
  ticker: string;
  name: string;
  years: number;
  sector: string;
  price: number;
  dividendYield: number | null;
  dividendRate: number | null;
}

export async function GET() {
  try {
    // Fetch dividend summary and price data for all aristocrats in parallel.
    const results = await Promise.allSettled(
      aristocratsData.map(async (aristocrat) => {
        const [quote, summary] = await Promise.all([
          yahooFinance.quote(aristocrat.ticker, {}, { validateResult: false }),
          yahooFinance.quoteSummary(aristocrat.ticker, {
            modules: ['summaryDetail'],
          }),
        ]);

        return { quote, summary };
      }),
    );

    // Process results and enrich with live data
    const enrichedAristocrats: Aristocrat[] = results
      .map((result, index) => {
        if (result.status !== 'fulfilled') {
          // Return base data even if quote fails
          return {
            ...aristocratsData[index],
            price: 0,
            dividendYield: null,
            dividendRate: null,
          };
        }

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const q = result.value.quote as any;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const summary = result.value.summary as any;
        const price = q?.regularMarketPrice ?? 0;
        const dividendRate = summary?.summaryDetail?.dividendRate ?? null;

        if (!q) {
          return {
            ...aristocratsData[index],
            price: 0,
            dividendYield: null,
            dividendRate: null,
          };
        }

        return {
          ticker: aristocratsData[index].ticker,
          name: aristocratsData[index].name,
          years: aristocratsData[index].years,
          sector: aristocratsData[index].sector,
          price,
          dividendYield: calculateDividendYield(
            dividendRate,
            price,
            summary?.summaryDetail?.dividendYield,
          ),
          dividendRate,
        } as Aristocrat;
      })
      .sort((a, b) => b.years - a.years); // Sort by years descending

    return NextResponse.json(enrichedAristocrats, {
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch (error) {
    console.error('Error fetching dividend aristocrats:', error);
    return NextResponse.json([], {
      status: 200,
      headers: { 'Cache-Control': 'no-store' },
    });
  }
}
