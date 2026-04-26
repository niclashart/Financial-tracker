import { createClient } from '@/lib/supabase/server';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const month = searchParams.get('month');

  let query = supabase
    .from('budgets')
    .select('*')
    .eq('user_id', user.id)
    .order('category');

  if (month) query = query.eq('month', month);

  const { data: budgets, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const budgetsWithSpend = await Promise.all((budgets ?? []).map(async (budget) => {
    const { data: txs } = await supabase
      .from('transactions')
      .select('amount')
      .eq('user_id', user.id)
      .eq('category', budget.category)
      .gte('date', `${budget.month}-01`)
      .lt('date', `${budget.month}-32`);
    const spent = (txs ?? []).reduce((sum, t) => sum + Math.abs(t.amount), 0);
    return { ...budget, current_spend: spent };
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
    .insert({ user_id: user.id, category, monthly_limit, month })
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