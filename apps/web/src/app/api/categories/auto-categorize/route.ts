import { createClient } from '@/lib/supabase/server';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { vendor } = (await request.json().catch(() => null)) ?? {};
  if (typeof vendor !== 'string' || !vendor) return NextResponse.json({ category_name: null });

  const { data: rules } = await supabase
    .from('category_rules')
    .select('vendor_pattern, category_id, categories(name)')
    .eq('user_id', user.id)
    .order('priority');

  if (!rules || rules.length === 0) return NextResponse.json({ category_name: null });

  const vendorLower = vendor.toLowerCase();
  const match = rules.find((r) => vendorLower.includes(r.vendor_pattern.toLowerCase()));

  if (match && match.categories) {
    const cat = Array.isArray(match.categories) ? match.categories[0] : match.categories;
    const name = (cat as Record<string, unknown>)?.name as string | undefined;
    return NextResponse.json({ category_name: name ?? null });
  }

  return NextResponse.json({ category_name: null });
}
