import { NextResponse } from 'next/server';
import YahooFinance from 'yahoo-finance2';
import aristocratsData from '../../../../../../../../data/dividend-aristocrats.json';

const yahooFinance = new YahooFinance();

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
    // Fetch quotes for all aristocrats in parallel
    const results = await Promise.allSettled(
      aristocratsData.map((aristocrat) =>
        yahooFinance.quote(aristocrat.ticker, {}, { validateResult: false }),
      ),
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
        const q = result.value as any;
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
          price: q.regularMarketPrice ?? 0,
          dividendYield: q.dividendYield ? q.dividendYield * 100 : null,
          dividendRate: q.dividendRate ?? null,
        } as Aristocrat;
      })
      .sort((a, b) => b.years - a.years); // Sort by years descending

    return NextResponse.json(enrichedAristocrats);
  } catch (error) {
    console.error('Error fetching dividend aristocrats:', error);
    return NextResponse.json([], { status: 200 });
  }
}
