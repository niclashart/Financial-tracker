import { NextRequest, NextResponse } from 'next/server';
import { BrokerAccountCreate, parseBody } from '@/lib/validation';
import { DEFAULT_CURRENCY } from '@/lib/format';
import { createClient } from '@/lib/supabase/server';

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { data, error } = await supabase
    .from('accounts')
    .select('id, name, type, currency')
    .eq('user_id', user.id)
    .in('type', ['investment', 'broker'])
    .eq('is_active', true)
    .order('created_at', { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data);
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { data: body, response } = await parseBody(request, BrokerAccountCreate);
  if (response) return response;

  let { currency } = body;
  if (!currency) {
    const { data: profile } = await supabase.from('profiles').select('currency').eq('id', user.id).single();
    currency = profile?.currency ?? DEFAULT_CURRENCY;
  }

  const { data, error } = await supabase
    .from('accounts')
    .insert({ user_id: user.id, name: body.name, type: 'broker', currency })
    .select('id, name, type, currency')
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json(data, { status: 201 });
}
