import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { convertQuote } from '@/lib/currency';
import { getQuote, loadConverter } from '@/lib/yahoo-finance';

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
      const { convert } = await loadConverter(targetCurrency, [quote.currency]);
      const converted = convertQuote(quote, targetCurrency, convert);
      // Without a rate this fails: a price in the wrong currency would be saved as if it were right.
      if (!converted) {
        return NextResponse.json({ error: `No exchange rate for ${quote.currency}` }, { status: 503 });
      }
      return NextResponse.json(converted);
    }

    return NextResponse.json(quote);
  } catch (err) {
    console.error('Quote fetch error:', err);
    return NextResponse.json({ error: 'Failed to fetch quote' }, { status: 500 });
  }
}
