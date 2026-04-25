import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { searchTickers } from '@/lib/yahoo-finance';

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const query = request.nextUrl.searchParams.get('query') ?? '';

  try {
    const results = await searchTickers(query);
    return NextResponse.json({ results });
  } catch (err) {
    console.error('Ticker lookup error:', err);
    return NextResponse.json({ results: [] });
  }
}
