import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { encrypt, decrypt } from '@/lib/crypto';
import type { T212Credentials, T212Environment } from '@/lib/trading212/types';

function parseStoredCredentials(value: string): T212Credentials | null {
  try {
    const parsed = JSON.parse(value) as Partial<T212Credentials>;
    if (typeof parsed.apiKey === 'string' && typeof parsed.apiSecret === 'string') {
      return {
        apiKey: parsed.apiKey,
        apiSecret: parsed.apiSecret,
        environment: parsed.environment === 'demo' ? 'demo' : 'live',
      };
    }
  } catch {
    return null;
  }

  return null;
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { account_id, api_key, api_secret, environment } = body as {
      account_id: string;
      api_key: string;
      api_secret: string;
      environment?: T212Environment;
    };

    if (!account_id || !api_key || !api_secret) {
      return NextResponse.json({ error: 'Missing account_id, api_key, or api_secret' }, { status: 400 });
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

    const encrypted = encrypt(JSON.stringify({
      apiKey: api_key.trim(),
      apiSecret: api_secret.trim(),
      environment: environment === 'demo' ? 'demo' : 'live',
    } satisfies T212Credentials));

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
    const { data: accounts, error } = await supabase
      .from('accounts')
      .select('id, broker_api_key_encrypted')
      .eq('user_id', user.id)
      .not('broker_api_key_encrypted', 'is', null);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const storedKeys = (accounts ?? []).flatMap((account) => {
      if (!account.broker_api_key_encrypted) return [];

      try {
        const decrypted = decrypt(account.broker_api_key_encrypted);
        const credentials = parseStoredCredentials(decrypted);
        const apiKey = credentials?.apiKey ?? decrypted;

        return [{
          account_id: account.id,
          has_key: true,
          masked: `****${apiKey.slice(-4)}`,
          environment: credentials?.environment ?? 'live',
        }];
      } catch {
        return [];
      }
    });

    return NextResponse.json(storedKeys);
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
    const decrypted = decrypt(account.broker_api_key_encrypted);
    const credentials = parseStoredCredentials(decrypted);
    const apiKey = credentials?.apiKey ?? decrypted;
    const masked = `****${apiKey.slice(-4)}`;
    return NextResponse.json({ has_key: true, masked, environment: credentials?.environment ?? 'live' });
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
