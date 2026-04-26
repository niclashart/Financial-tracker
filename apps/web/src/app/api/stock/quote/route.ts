import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getQuote, getExchangeRate } from '@/lib/yahoo-finance';

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const ticker = request.nextUrl.searchParams.get('ticker') ?? '';
  const targetCurrency = request.nextUrl.searchParams.get('currency');

  if (!ticker) {
    return NextResponse.json({ error: 'Missing ticker parameter' }, { status: 400 });
  }

  try {
    const quote = await getQuote(ticker);

    if (targetCurrency && targetCurrency !== quote.currency) {
      try {
        const rate = await getExchangeRate(quote.currency, targetCurrency);
        return NextResponse.json({
          ...quote,
          price: +(quote.price * rate).toFixed(4),
          previousClose: quote.previousClose ? +(quote.previousClose * rate).toFixed(4) : null,
          change: +(quote.change * rate).toFixed(4),
          currency: targetCurrency,
          exchangeRate: rate,
        });
      } catch { /* return unconverted */ }
    }

    return NextResponse.json(quote);
  } catch (err) {
    console.error('Quote fetch error:', err);
    return NextResponse.json({ error: 'Failed to fetch quote' }, { status: 500 });
  }
}
