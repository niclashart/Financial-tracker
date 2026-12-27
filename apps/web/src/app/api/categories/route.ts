import { createClient } from '@/lib/supabase/server';
import { NextRequest, NextResponse } from 'next/server';
import { CategoryCreate, CategoryUpdate, parseBody } from '@/lib/validation';

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { data: categories, error } = await supabase
    .from('categories')
    .select('*')
    .eq('user_id', user.id)
    .order('sort_order');

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const { data: rules } = await supabase
    .from('category_rules')
    .select('*')
    .eq('user_id', user.id)
    .order('priority');

  return NextResponse.json({ categories: categories ?? [], rules: rules ?? [] });
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { data: body, response } = await parseBody(request, CategoryCreate);
  if (response) return response;
  const { name, icon, color, type } = body;

  const { data, error } = await supabase
    .from('categories')
    .insert({ user_id: user.id, name, icon: icon || '📁', color: color || '#DA5427', type: type || 'expense' })
    .select()
    .single();

  if (error) {
    if (error.code === '23505') return NextResponse.json({ error: 'Category already exists' }, { status: 409 });
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { data: body, response } = await parseBody(request, CategoryUpdate);
  if (response) return response;
  const { id, ...updates } = body;

  const { data: existing } = await supabase
    .from('categories')
    .select('is_system')
    .eq('id', id)
    .single();

  if (existing?.is_system && updates.name) {
    delete updates.name;
  }

  const { data, error } = await supabase
    .from('categories')
    .update(updates)
    .eq('id', id)
    .eq('user_id', user.id)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

export async function DELETE(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const id = request.nextUrl.searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'ID is required' }, { status: 400 });

  const { data: existing } = await supabase
    .from('categories')
    .select('is_system')
    .eq('id', id)
    .single();

  if (existing?.is_system) return NextResponse.json({ error: 'Cannot delete system categories' }, { status: 403 });

  const { error } = await supabase
    .from('categories')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
