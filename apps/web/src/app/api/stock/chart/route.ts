import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getChart } from '@/lib/yahoo-finance';
import type { ChartRange } from '@financeos/core';

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const ticker = request.nextUrl.searchParams.get('ticker') ?? '';
  const range = (request.nextUrl.searchParams.get('range') ?? '1M') as ChartRange;

  if (!ticker) {
    return NextResponse.json({ error: 'Missing ticker parameter' }, { status: 400 });
  }

  try {
    const data = await getChart(ticker, range);
    return NextResponse.json({ data, ticker, range });
  } catch (err) {
    console.error('Chart fetch error:', err);
    return NextResponse.json({ error: 'Failed to fetch chart data' }, { status: 500 });
  }
}
