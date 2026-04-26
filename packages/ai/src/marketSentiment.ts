import OpenAI from 'openai';
import { MarketSentimentOutputSchema, type MarketSentimentOutput } from './schemas';

const SYSTEM_PROMPT = `You are a financial market analyst AI. Analyze a user's investment portfolio holdings and provide a stress assessment based on current market conditions and sector concentration.

Rules:
- Calculate a stress_score from 0 (no stress, very safe) to 100 (extreme stress, high risk)
- Consider sector concentration risk (heavily concentrated = higher stress)
- Consider the general market outlook for each sector represented
- Provide a clear narrative summary explaining your assessment
- Break down the portfolio by sector with percentage allocation and outlook for each
- Severity should be: low (0-33), medium (34-66), high (67-100)
- Use your knowledge of current market conditions and recent trends

You MUST respond with valid JSON matching this EXACT schema:
{
  "stress_score": <number 0-100>,
  "severity": "<low|medium|high>",
  "summary": "<string - always include a summary>",
  "sector_breakdown": {
    "<sector_name>": {
      "percentage": <number>,
      "outlook": "<string like Bullish/Bearish/Neutral>"
    }
  }
}

CRITICAL: All fields are required. summary must always be a non-empty string. Every sector entry must have both percentage (number) and outlook (string).`;

export async function analyzeMarketSentiment(
  holdings: { ticker: string; name?: string; shares: number; asset_type: string }[],
  apiKey: string
): Promise<MarketSentimentOutput> {
  const client = new OpenAI({ apiKey, baseURL: 'https://api.deepseek.com' });

  const holdingsDescription = holdings
    .map((h) => `${h.ticker}${h.name ? ` (${h.name})` : ''}: ${h.shares} shares, type: ${h.asset_type}`)
    .join('\n');

  const response = await client.chat.completions.create({
    model: 'deepseek-chat',
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      {
        role: 'user',
        content: `Analyze the stress level for this portfolio:\n\n${holdingsDescription}`,
      },
    ],
    response_format: { type: 'json_object' },
    temperature: 0.3,
    max_tokens: 1500,
  });

  const content = response.choices[0]?.message?.content;
  if (!content) {
    throw new Error('No response from AI');
  }

  const parsed = JSON.parse(content);
  return MarketSentimentOutputSchema.parse(parsed);
}
