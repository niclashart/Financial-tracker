import { createClient } from '@/lib/supabase/server';
import { NextRequest, NextResponse } from 'next/server';

function toDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function normalizeMonthKey(month: string) {
  return month.length === 7 ? `${month}-01` : month;
}

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const monthParam = searchParams.get('month');
  const month = monthParam ? normalizeMonthKey(monthParam) : null;

  let query = supabase
    .from('budgets')
    .select('*')
    .eq('user_id', user.id)
    .order('category');

  if (month) query = query.eq('month', month);

  const { data: budgets, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const { data: accounts } = await supabase
    .from('accounts')
    .select('id')
    .eq('user_id', user.id);

  const accountIds = (accounts ?? []).map((account) => account.id);
  const categories = [...new Set((budgets ?? []).map((budget) => budget.category))];
  const spendByCategory = new Map<string, number>();

  if (accountIds.length > 0 && categories.length > 0) {
    const firstMonth = month ?? budgets?.[0]?.month;
    const monthStart = firstMonth ? new Date(firstMonth) : new Date();
    const periodStart = new Date(monthStart.getFullYear(), monthStart.getMonth(), 1);
    const periodEnd = new Date(monthStart.getFullYear(), monthStart.getMonth() + 1, 1);

    const { data: txs, error: txError } = await supabase
      .from('transactions')
      .select('amount, category')
      .in('account_id', accountIds)
      .in('category', categories)
      .gte('date', toDateKey(periodStart))
      .lt('date', toDateKey(periodEnd));

    if (txError) return NextResponse.json({ error: txError.message }, { status: 500 });

    for (const tx of txs ?? []) {
      const category = tx.category ?? 'Other';
      spendByCategory.set(category, (spendByCategory.get(category) ?? 0) + Math.abs(Number(tx.amount)));
    }
  }

  const budgetsWithSpend = (budgets ?? []).map((budget) => ({
    ...budget,
    current_spend: spendByCategory.get(budget.category) ?? 0,
  }));

  return NextResponse.json(budgetsWithSpend);
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json();
  const { category, monthly_limit, month } = body;
  if (!category || !monthly_limit || !month) {
    return NextResponse.json({ error: 'category, monthly_limit, month required' }, { status: 400 });
  }

  const { data, error } = await supabase
    .from('budgets')
    .insert({ user_id: user.id, category, monthly_limit, month: normalizeMonthKey(month) })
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

  const body = await request.json();
  const { id, monthly_limit } = body;
  if (!id || !monthly_limit) {
    return NextResponse.json({ error: 'id and monthly_limit required' }, { status: 400 });
  }

  const { data, error } = await supabase
    .from('budgets')
    .update({ monthly_limit })
    .eq('id', id)
    .eq('user_id', user.id)
    .select()
    .single();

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
