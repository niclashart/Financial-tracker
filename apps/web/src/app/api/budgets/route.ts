import { createClient } from '@/lib/supabase/server';
import { NextRequest, NextResponse } from 'next/server';
import { withCurrentSpend } from '@/lib/budget-spend';
import { DEFAULT_CURRENCY } from '@/lib/format';
import { BudgetCreate, BudgetMonth, BudgetUpdate, parseBody } from '@/lib/validation';

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const monthParam = searchParams.get('month');
  const parsedMonth = monthParam ? BudgetMonth.safeParse(monthParam) : null;
  if (parsedMonth && !parsedMonth.success) return NextResponse.json({ error: 'Invalid month' }, { status: 400 });
  const month = parsedMonth?.data ?? null;

  let query = supabase
    .from('budgets')
    .select('*')
    .eq('user_id', user.id)
    .order('category');

  if (month) query = query.eq('month', month);

  const { data: budgets, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const { data: profile } = await supabase.from('profiles').select('currency').eq('id', user.id).single();

  try {
    // Without a month the list spans several months, and each budget counts its own.
    const months = [...new Set(budgets.map((budget) => budget.month as string))];
    const results = await Promise.all(
      months.map((m) =>
        withCurrentSpend(
          supabase,
          user.id,
          profile?.currency ?? DEFAULT_CURRENCY,
          m,
          budgets.filter((budget) => budget.month === m),
        ),
      ),
    );
    const missing = [...new Set(results.flatMap((result) => result.missing))];
    if (missing.length > 0) {
      return NextResponse.json({ error: `No exchange rate for ${missing.join(', ')}` }, { status: 503 });
    }
    return NextResponse.json(results.flatMap((result) => result.budgets));
  } catch (err) {
    console.error('Loading budget spend failed:', err);
    return NextResponse.json({ error: 'Failed to load spending' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { data: body, response } = await parseBody(request, BudgetCreate);
  if (response) return response;

  const { data, error } = await supabase
    .from('budgets')
    .insert({ ...body, user_id: user.id })
    .select()
    .single();

  if (error) {
    if (error.code === '23505') {
      return NextResponse.json({ error: 'Budget already exists for this category and month' }, { status: 409 });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { data: body, response } = await parseBody(request, BudgetUpdate);
  if (response) return response;
  const { id, monthly_limit } = body;

  const { data, error } = await supabase
    .from('budgets')
    .update({ monthly_limit })
    .eq('id', id)
    .eq('user_id', user.id)
    .select()
    .maybeSingle();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!data) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  return NextResponse.json(data);
}

export async function DELETE(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 });

  const { error } = await supabase
    .from('budgets')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ success: true });
}
