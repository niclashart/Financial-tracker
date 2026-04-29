import { readFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import Stripe from 'stripe';

// Load .env.local
const __dirname = dirname(fileURLToPath(import.meta.url));
const envPath = resolve(__dirname, '..', '.env.local');
try {
  const envContent = readFileSync(envPath, 'utf-8');
  for (const line of envContent.split('\n')) {
    const match = line.match(/^([^#=]+)=(.*)$/);
    if (match) {
      const [, key, value] = match;
      if (!process.env[key.trim()]) {
        process.env[key.trim()] = value.trim();
      }
    }
  }
} catch {
  // .env.local not found, rely on existing env vars
}

if (!process.env.STRIPE_SECRET_KEY) {
  console.error('STRIPE_SECRET_KEY not found. Add it to apps/web/.env.local');
  process.exit(1);
}

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: '2026-04-22.dahlia',
});

async function main() {
  const basicProduct = await stripe.products.create({
    name: 'FinanceOS Basic',
    description: 'Transactions, budgets, goals, basic AI insights, accounts',
  });

  const basicPrice = await stripe.prices.create({
    product: basicProduct.id,
    unit_amount: 500,
    currency: 'eur',
    recurring: { interval: 'month' },
  });

  const proProduct = await stripe.products.create({
    name: 'FinanceOS Pro',
    description: 'Everything in Basic + insurance, advanced AI, investments',
  });

  const proPrice = await stripe.prices.create({
    product: proProduct.id,
    unit_amount: 1200,
    currency: 'eur',
    recurring: { interval: 'month' },
  });

  console.log('STRIPE_BASIC_PRICE_ID=' + basicPrice.id);
  console.log('STRIPE_PRO_PRICE_ID=' + proPrice.id);
}

main().catch(console.error);
