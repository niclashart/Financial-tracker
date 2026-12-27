import { NextRequest, NextResponse } from 'next/server';
import { PolicyAnalyzerOutputSchema } from '@financeos/ai';
import { createClient } from '@/lib/supabase/server';
import { parseBody } from '@/lib/validation';

/** The model may return text such as "yearly", which a DATE column rejects. */
function isoDate(value: string | null | undefined) {
  return value && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) ? value : null;
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { data: policy, response } = await parseBody(request, PolicyAnalyzerOutputSchema);
  if (response) return response;

  const { data, error } = await supabase
    .from('insurance_policies')
    .insert({
      user_id: user.id,
      provider: policy.provider,
      type: policy.type,
      coverage_limit: policy.coverage_limit,
      premium_monthly: policy.premium_monthly,
      deductible: policy.deductible,
      exclusions: policy.exclusions,
      renewal_date: isoDate(policy.renewal_date),
      raw_text_summary: { summary: policy.summary },
    })
    .select('id')
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json(data, { status: 201 });
}
