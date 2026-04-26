import OpenAI from 'openai';
import { FearGreedOutputSchema, type FearGreedOutput } from './schemas';

const SYSTEM_PROMPT = `You are a financial market analyst AI. Generate a Fear & Greed Index value for the current stock market based on your knowledge of recent market conditions, economic indicators, and financial trends.

Consider these factors:
- Stock market momentum (S&P 500, major indices recent performance)
- Market volatility (VIX level and trends)
- Interest rate environment and central bank policy
- Economic indicators (GDP, employment, inflation)
- Credit spreads and bond market conditions
- Investor sentiment indicators (fund flows, IPO activity)
- Geopolitical risks and their market impact

You MUST respond with valid JSON matching this EXACT schema:
{
  "value": <number 0-100 where 0=Extreme Fear, 100=Extreme Greed>,
  "label": "<Extreme Fear|Fear|Neutral|Greed|Extreme Greed>",
  "summary": "<string - 2-3 sentence market outlook>",
  "factors": [
    {
      "name": "<factor name like 'Market Momentum' or 'VIX Volatility'>",
      "signal": "<Fear|Neutral|Greed>",
      "detail": "<brief explanation>"
    }
  ]
}

CRITICAL: All fields are required. value must be a number 0-100. label must exactly match one of the five options. summary must be non-empty. Include at least 4 factors.`;

export async function generateFearGreedIndex(apiKey: string): Promise<FearGreedOutput> {
  const client = new OpenAI({ apiKey, baseURL: 'https://api.deepseek.com' });

  const today = new Date().toISOString().split('T')[0];

  const response = await client.chat.completions.create({
    model: 'deepseek-chat',
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      {
        role: 'user',
        content: `Generate the current Fear & Greed Index assessment for the stock market as of ${today}. Base your analysis on the most recent market conditions you are aware of.`,
      },
    ],
    response_format: { type: 'json_object' },
    temperature: 0.4,
    max_tokens: 1200,
  });

  const content = response.choices[0]?.message?.content;
  if (!content) {
    throw new Error('No response from AI');
  }

  const parsed = JSON.parse(content);
  return FearGreedOutputSchema.parse(parsed);
}
