import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { data: sub } = await supabase
    .from('subscriptions')
    .select('*')
    .eq('user_id', user.id)
    .single();

  if (!sub) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  const trialActive = sub.status === 'trial' && new Date(sub.trial_ends_at) > new Date();

  return NextResponse.json({
    ...sub,
    trial_active: trialActive,
    effective_plan: trialActive ? 'pro' : sub.plan,
  });
}