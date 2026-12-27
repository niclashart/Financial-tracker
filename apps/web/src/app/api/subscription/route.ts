import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { resolveAccess } from '@/lib/access';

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

  const access = resolveAccess(sub);

  return NextResponse.json({
    ...sub,
    trial_active: access.trialActive,
    effective_plan: access.plan,
    has_access: access.hasAccess,
  });
}