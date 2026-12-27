import { createClient } from '@/lib/supabase/server';
import { resolveAccess, type SubscriptionCheck } from '@/lib/access';

export async function getSubscription(userId: string): Promise<SubscriptionCheck> {
  const supabase = await createClient();
  const { data, error } = await supabase.from('subscriptions').select('*').eq('user_id', userId).maybeSingle();
  if (error) throw new Error(`Failed to load subscription: ${error.message}`);
  return resolveAccess(data);
}
