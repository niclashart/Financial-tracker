import { z } from 'zod';

// --- Smart Parse Schemas ---

export const SmartParseInputSchema = z.string().min(1).max(500);

export const SmartParseOutputSchema = z.object({
  amount: z.number().positive(),
  category: z.string(),
  vendor: z.string(),
  date: z.string().describe('ISO date string, YYYY-MM-DD'),
  description: z.string().optional(),
  type: z.enum(['income', 'expense']),
});

export type SmartParseOutput = z.infer<typeof SmartParseOutputSchema>;

// --- Policy Analyzer Schemas ---

export const PolicyAnalyzerInputSchema = z.string().min(10).max(50000);

export const PolicyAnalyzerOutputSchema = z.object({
  provider: z.string(),
  type: z.enum([
    'health',
    'auto',
    'home',
    'life',
    'umbrella',
    'disability',
    'travel',
  ]),
  coverage_limit: z.number().nullable(),
  premium_monthly: z.number().nullable(),
  deductible: z.number().nullable(),
  exclusions: z.array(z.string()),
  renewal_date: z.string().nullable().describe('ISO date string, YYYY-MM-DD, or null if not found'),
  summary: z.string().describe('Plain-English summary of the policy'),
});

export type PolicyAnalyzerOutput = z.infer<typeof PolicyAnalyzerOutputSchema>;

// --- Market Sentiment Schemas ---

export const MarketSentimentInputSchema = z.object({
  holdings: z.array(
    z.object({
      ticker: z.string(),
      name: z.string().optional(),
      shares: z.number(),
      asset_type: z.string(),
    })
  ),
});

export const MarketSentimentOutputSchema = z.object({
  stress_score: z.coerce.number().min(0).max(100),
  severity: z.enum(['low', 'medium', 'high']),
  summary: z.string().default('Analysis complete.'),
  sector_breakdown: z.record(
    z.object({
      percentage: z.coerce.number(),
      outlook: z.string().default('Neutral'),
    })
  ).optional().default({}),
});

export type MarketSentimentOutput = z.infer<typeof MarketSentimentOutputSchema>;

// --- Fear & Greed Index Schemas ---

export const FearGreedOutputSchema = z.object({
  value: z.coerce.number().min(0).max(100),
  label: z.enum(['Extreme Fear', 'Fear', 'Neutral', 'Greed', 'Extreme Greed']),
  summary: z.string().default('Market analysis complete.'),
  factors: z.array(
    z.object({
      name: z.string(),
      signal: z.enum(['Fear', 'Neutral', 'Greed']),
      detail: z.string().default(''),
    })
  ).optional().default([]),
});

export type FearGreedOutput = z.infer<typeof FearGreedOutputSchema>;
