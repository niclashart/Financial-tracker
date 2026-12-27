import { NextRequest, NextResponse } from 'next/server';
import { stripe } from '@/lib/stripe';
import { syncSubscription } from '@/lib/stripe-sync';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';

/** Stripe often redirects before its webhook arrives; without this the new customer would hit the paywall. */
export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const sessionId = request.nextUrl.searchParams.get('session_id');

  if (user && sessionId) {
    try {
      const session = await stripe.checkout.sessions.retrieve(sessionId);
      if (session.metadata?.user_id === user.id && typeof session.subscription === 'string') {
        await syncSubscription(stripe, createAdminClient(), session.subscription);
      }
    } catch (error) {
      console.error('Checkout confirmation failed, waiting for the webhook:', error);
    }
  }
  return NextResponse.redirect(new URL('/dashboard', request.nextUrl.origin));
}
