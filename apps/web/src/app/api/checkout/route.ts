import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { stripe } from '@/lib/stripe';
import { prepareCheckout } from '@/lib/stripe-sync';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';

const CheckoutSchema = z.object({ plan: z.enum(['basic', 'pro']) });

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const parsed = CheckoutSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Invalid plan' }, { status: 400 });
  const { plan } = parsed.data;

  const origin = request.headers.get('origin') ?? request.nextUrl.origin;

  try {
    const { data: sub, error } = await supabase
      .from('subscriptions')
      .select('stripe_customer_id')
      .eq('user_id', user.id)
      .single();
    if (error) throw new Error(error.message);

    let customerId: string | null = sub.stripe_customer_id;
    if (!customerId) {
      const customer = await stripe.customers.create(
        { email: user.email, metadata: { user_id: user.id } },
        { idempotencyKey: `customer-${user.id}` }, // two clicks at once must not create two customers
      );
      customerId = customer.id;
      // Webhooks find the user through this id, so it has to be stored before paying.
      const { error: updateError } = await createAdminClient()
        .from('subscriptions')
        .update({ stripe_customer_id: customerId })
        .eq('user_id', user.id);
      if (updateError) throw new Error(updateError.message);
    }

    // A second checkout would create a second, separately billed subscription.
    if ((await prepareCheckout(stripe, customerId)) === 'already-subscribed') {
      const portal = await stripe.billingPortal.sessions.create({
        customer: customerId,
        return_url: `${origin}/settings`,
      });
      return NextResponse.json({ url: portal.url });
    }

    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      mode: 'subscription',
      line_items: [
        { price: plan === 'pro' ? process.env.STRIPE_PRO_PRICE_ID! : process.env.STRIPE_BASIC_PRICE_ID!, quantity: 1 },
      ],
      success_url: `${origin}/api/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/pricing?checkout=canceled`,
      metadata: { user_id: user.id, plan },
    });
    return NextResponse.json({ url: session.url });
  } catch (error) {
    console.error('Checkout failed:', error);
    return NextResponse.json({ error: 'Checkout failed' }, { status: 502 });
  }
}
