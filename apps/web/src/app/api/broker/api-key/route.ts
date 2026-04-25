import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { encrypt, decrypt } from '@/lib/crypto';

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { account_id, api_key } = body as { account_id: string; api_key: string };

    if (!account_id || !api_key) {
      return NextResponse.json({ error: 'Missing account_id or api_key' }, { status: 400 });
    }

    // Verify account belongs to user
    const { data: account } = await supabase
      .from('accounts')
      .select('id, type')
      .eq('id', account_id)
      .eq('user_id', user.id)
      .single();

    if (!account) {
      return NextResponse.json({ error: 'Account not found' }, { status: 404 });
    }

    const encrypted = encrypt(api_key);

    const { error } = await supabase
      .from('accounts')
      .update({ broker_api_key_encrypted: encrypted })
      .eq('id', account_id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: 'Failed to save API key' }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const accountId = searchParams.get('account_id');

  if (!accountId) {
    return NextResponse.json({ error: 'Missing account_id' }, { status: 400 });
  }

  const { data: account } = await supabase
    .from('accounts')
    .select('broker_api_key_encrypted')
    .eq('id', accountId)
    .eq('user_id', user.id)
    .single();

  if (!account?.broker_api_key_encrypted) {
    return NextResponse.json({ has_key: false });
  }

  try {
    const apiKey = decrypt(account.broker_api_key_encrypted);
    // Only return last 4 chars for display
    const masked = `****${apiKey.slice(-4)}`;
    return NextResponse.json({ has_key: true, masked });
  } catch {
    return NextResponse.json({ has_key: false, error: 'Failed to decrypt key' });
  }
}

export async function DELETE(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { account_id } = body as { account_id: string };

    if (!account_id) {
      return NextResponse.json({ error: 'Missing account_id' }, { status: 400 });
    }

    await supabase
      .from('accounts')
      .update({ broker_api_key_encrypted: null })
      .eq('id', account_id)
      .eq('user_id', user.id);

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: 'Failed to delete API key' }, { status: 500 });
  }
}
