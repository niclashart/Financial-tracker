import { NextResponse } from 'next/server';
import YahooFinance from 'yahoo-finance2';
import kingsData from '../../../../../../../../data/dividend-kings.json';

const yahooFinance = new YahooFinance();

interface King {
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
    // Fetch quotes for all kings in parallel
    const results = await Promise.allSettled(
      kingsData.map((king) =>
        yahooFinance.quote(king.ticker, {}, { validateResult: false }),
      ),
    );

    // Process results and enrich with live data
    const enrichedKings: King[] = results
      .map((result, index) => {
        if (result.status !== 'fulfilled') {
          // Return base data even if quote fails
          return {
            ...kingsData[index],
            price: 0,
            dividendYield: null,
            dividendRate: null,
          };
        }

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const q = result.value as any;
        if (!q) {
          return {
            ...kingsData[index],
            price: 0,
            dividendYield: null,
            dividendRate: null,
          };
        }

        return {
          ticker: kingsData[index].ticker,
          name: kingsData[index].name,
          years: kingsData[index].years,
          sector: kingsData[index].sector,
          price: q.regularMarketPrice ?? 0,
          dividendYield: q.dividendYield ? q.dividendYield * 100 : null,
          dividendRate: q.dividendRate ?? null,
        } as King;
      })
      .sort((a, b) => b.years - a.years); // Sort by years descending

    return NextResponse.json(enrichedKings);
  } catch (error) {
    console.error('Error fetching dividend kings:', error);
    return NextResponse.json([], { status: 200 });
  }
}
