import { NextResponse } from 'next/server';
import { calculateRiskScore } from '@financeos/core';
import { DEFAULT_CURRENCY } from '@/lib/format';
import { loadRiskInput } from '@/lib/risk-input';
import { createClient } from '@/lib/supabase/server';

export async function POST() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { data: profile } = await supabase.from('profiles').select('currency').eq('id', user.id).single();
  try {
    const { input, missing } = await loadRiskInput(supabase, user.id, profile?.currency ?? DEFAULT_CURRENCY);
    return NextResponse.json({ ...calculateRiskScore(input), missingRates: missing });
  } catch (error) {
    console.error('Risk score failed:', error);
    return NextResponse.json({ error: 'Failed to calculate the risk score' }, { status: 500 });
  }
}
