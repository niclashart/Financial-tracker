import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

const DAILY_AI_REQUESTS = 50;

/** Every AI call costs money: returns an error response unless the user is signed in and within quota. */
export async function guardAiRequest(): Promise<NextResponse | null> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { data: allowed, error } = await supabase.rpc('consume_ai_quota', { daily_limit: DAILY_AI_REQUESTS });
  if (error) {
    console.error('AI quota check failed:', error.message);
    return NextResponse.json({ error: 'AI service unavailable' }, { status: 503 });
  }
  if (!allowed) return NextResponse.json({ error: 'Daily AI limit reached' }, { status: 429 });
  return null;
}
