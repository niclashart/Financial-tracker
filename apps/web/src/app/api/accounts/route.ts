import { NextRequest, NextResponse } from 'next/server';
import { AccountCreate, parseBody } from '@/lib/validation';
import { DEFAULT_CURRENCY } from '@/lib/format';
import { createClient } from '@/lib/supabase/server';

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { data: body, response } = await parseBody(request, AccountCreate);
  if (response) return response;

  let { currency } = body;
  if (!currency) {
    const { data: profile } = await supabase.from('profiles').select('currency').eq('id', user.id).single();
    currency = profile?.currency ?? DEFAULT_CURRENCY;
  }

  const { data, error } = await supabase
    .from('accounts')
    .insert({ ...body, currency, user_id: user.id })
    .select()
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json(data, { status: 201 });
}

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { data, error } = await supabase
    .from('accounts')
    .select('*')
    .eq('user_id', user.id)
    .eq('is_active', true);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data);
}
