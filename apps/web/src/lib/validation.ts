import { NextResponse } from 'next/server';
import { z } from 'zod';

/** Parses a JSON body. Unknown fields are dropped, invalid ones answered with 400. */
export async function parseBody<S extends z.ZodTypeAny>(
  request: Request,
  schema: S,
): Promise<{ data: z.output<S>; response?: undefined } | { data?: undefined; response: NextResponse }> {
  const body: unknown = await request.json().catch(() => undefined);
  const parsed = schema.safeParse(body);
  if (parsed.success) return { data: parsed.data };

  const issue = parsed.error.issues[0];
  const field = issue.path.join('.');
  const error = body === undefined ? 'Invalid JSON body' : field ? `${field}: ${issue.message}` : issue.message;
  return { response: NextResponse.json({ error }, { status: 400 }) };
}

// Forms send numbers as strings and leave unknown values empty.
const emptyToNull = (value: unknown) => (value === '' || value === undefined ? null : value);
const toNumber = (value: unknown) => (typeof value === 'string' && value.trim() !== '' ? Number(value) : value);

const MAX_AMOUNT = 1e10;
const amount = z.preprocess(toNumber, z.number().min(-MAX_AMOUNT).max(MAX_AMOUNT));
const positive = z.preprocess(toNumber, z.number().positive().max(MAX_AMOUNT));
const notNegative = z.preprocess(toNumber, z.number().min(0).max(MAX_AMOUNT));
const optionalPrice = z.preprocess((value) => toNumber(emptyToNull(value)), z.number().min(0).max(MAX_AMOUNT).nullable());

const id = z.string().uuid();
const name = z.string().trim().min(1).max(200);
const text = (max: number) => z.preprocess(emptyToNull, z.string().trim().max(max).nullable());
const isoDate = z.string().refine((value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}, 'Invalid date');
const optionalDate = z.preprocess(emptyToNull, isoDate.nullable());
const month = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])(-01)?$/, 'Invalid month')
  .transform((value) => (value.length === 7 ? `${value}-01` : value));
const currency = z.string().regex(/^[A-Z]{3}$/, 'Invalid currency');
const assetType = z.enum([
  'stock', 'bond', 'etf', 'crypto', 'mutual_fund', 'gold', 'silver', 'copper', 'art', 'collectible', 'other',
]);
const period = z.enum(['weekly', 'monthly', 'yearly']);
const categoryType = z.enum(['income', 'expense', 'both']);

export const AccountCreate = z.object({
  name,
  type: z.enum(['bank', 'investment', 'insurance', 'credit', 'loan', 'cash']),
  currency: currency.optional(),
  balance: z.preprocess((value) => toNumber(emptyToNull(value)) ?? 0, z.number().min(-MAX_AMOUNT).max(MAX_AMOUNT)),
}).transform((account) => {
  // Debts are negative like overdrafts: a purchase then increases them, a repayment reduces them.
  const isDebt = account.type === 'credit' || account.type === 'loan';
  return isDebt && account.balance !== 0 ? { ...account, balance: -Math.abs(account.balance) } : account;
});
export const BrokerAccountCreate = z.object({ name, currency: currency.optional() });

export const TransactionCreate = z.object({
  account_id: id,
  amount: amount.refine((value) => value !== 0, 'Must not be 0'),
  category: text(100),
  vendor: text(200),
  description: text(1000),
  date: isoDate,
  source: z.enum(['manual', 'ai_parse', 'csv_import']).default('manual'),
});

export const HoldingCreate = z.object({
  account_id: id,
  ticker: z.string().trim().min(1).max(30).transform((value) => value.toUpperCase()),
  name: text(200),
  shares: positive,
  avg_cost_basis: optionalPrice,
  current_price: optionalPrice,
  asset_type: assetType,
  purchase_date: optionalDate,
  notes: text(2000),
});
export const HoldingUpdate = z.object({
  id,
  name: name.optional(),
  shares: positive.optional(),
  avg_cost_basis: notNegative.nullable().optional(),
  current_price: notNegative.nullable().optional(),
  asset_type: assetType.optional(),
  purchase_date: isoDate.nullable().optional(),
  notes: z.string().max(2000).nullable().optional(),
});
export const HoldingDelete = z
  .object({ id: id.optional(), ids: z.array(id).max(500).optional() })
  .transform((body) => body.ids ?? (body.id ? [body.id] : []))
  .refine((ids) => ids.length > 0, 'Missing holding id');

export const BudgetCreate = z.object({ category: name, monthly_limit: positive, month });
export const BudgetUpdate = z.object({ id, monthly_limit: positive });
export const BudgetMonth = month;

export const GoalCreate = z.object({
  name,
  target_amount: positive,
  deadline: optionalDate,
  emoji: z.string().min(1).max(16).optional(),
});
export const GoalUpdate = z.object({
  id,
  name: name.optional(),
  target_amount: positive.optional(),
  current_amount: notNegative.optional(),
  deadline: isoDate.nullable().optional(),
  emoji: z.string().min(1).max(16).optional(),
});

export const CategoryCreate = z.object({
  name,
  icon: z.string().max(16).optional(),
  color: z.string().max(32).optional(),
  type: categoryType.optional(),
});
export const CategoryUpdate = z.object({
  id,
  name: name.optional(),
  icon: z.string().min(1).max(16).optional(),
  color: z.string().min(1).max(32).optional(),
  type: categoryType.optional(),
  sort_order: z.number().int().min(0).max(10000).optional(),
});
export const CategoryRuleCreate = z.object({
  vendor_pattern: name,
  category_id: id,
  priority: z.number().int().min(0).max(10000).default(0),
});

export const RecurringCreate = z.object({
  vendor_name: name,
  amount: amount.refine((value) => value !== 0, 'Must not be 0'),
  category: text(100),
  period,
  next_due_date: optionalDate,
  logo_url: z.preprocess(emptyToNull, z.string().url().startsWith('https://').max(500).nullable()),
});
export const RecurringUpdate = z.object({
  id,
  vendor_name: name.optional(),
  amount: amount.refine((value) => value !== 0, 'Must not be 0').optional(),
  category: z.string().max(100).nullable().optional(),
  period: period.optional(),
  next_due_date: isoDate.nullable().optional(),
  logo_url: z.string().url().startsWith('https://').max(500).nullable().optional(),
});

export const CapitalGainCreate = z.object({
  account_id: id,
  ticker: z.string().trim().min(1).max(30),
  shares_sold: positive,
  sale_price: notNegative,
  cost_basis: notNegative,
  sale_date: isoDate,
  holding_id: z.preprocess(emptyToNull, id.nullable()),
});

export const NotificationUpdate = z
  .object({ id: id.optional(), mark_all: z.boolean().optional() })
  .refine((body) => body.id || body.mark_all, 'id required');

const ticker = z.string().trim().min(1).max(30);
const brokerDate = z.string().transform((value) => value.slice(0, 10)).pipe(isoDate);
export const PositionRecord = z.object({
  ticker,
  name: z.string().max(200),
  shares: positive,
  avg_price: notNegative,
  current_price: notNegative,
  currency: z.string().regex(/^[A-Za-z]{3}$/, 'Invalid currency'), // also GBX and GBp
});
export const OrderRecord = z.object({
  id: z.string().min(1).max(200),
  date: brokerDate,
  action: z.enum(['Buy', 'Sell']),
  ticker,
  shares: positive,
  total: notNegative,
});
export const DividendRecord = z.object({
  id: z.string().min(1).max(200),
  date: brokerDate,
  ticker,
  total: positive,
});
/** Records are checked one by one, so a bad row is reported instead of blocking the whole file. */
export const BrokerImport = z.object({
  account_id: id,
  type: z.enum(['positions', 'orders', 'dividends']),
  file_name: text(300),
  rows: z
    .array(z.object({ original: z.unknown(), status: z.string(), included: z.boolean() }))
    .max(20000),
});
