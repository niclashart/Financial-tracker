import OpenAI from 'openai';
import { SmartParseOutputSchema, type SmartParseOutput } from './schemas';

export function buildSmartParsePrompt(now: Date): string {
  return `You are a financial transaction parser. Extract structured data from natural language descriptions of financial transactions.

Rules:
- Parse the amount, category, vendor, date, and type (income/expense)
- Today's date is ${now.toISOString().split('T')[0]}
- If no date is mentioned, use today's date
- Categories should be one of: Groceries, Dining, Transport, Utilities, Entertainment, Shopping, Healthcare, Education, Housing, Insurance, Subscriptions, Travel, Income, Other
- Always respond with valid JSON matching the output schema
- If the description is ambiguous, make your best guess for category and vendor`;
}

export async function smartParse(userInput: string, apiKey: string): Promise<SmartParseOutput> {
  const client = new OpenAI({ apiKey, baseURL: 'https://api.deepseek.com' });

  const response = await client.chat.completions.create({
    model: 'deepseek-chat',
    messages: [
      { role: 'system', content: buildSmartParsePrompt(new Date()) },
      { role: 'user', content: userInput },
    ],
    response_format: { type: 'json_object' },
    temperature: 0.1,
    max_tokens: 300,
  });

  const content = response.choices[0]?.message?.content;
  if (!content) {
    throw new Error('No response from AI');
  }

  const parsed = JSON.parse(content);
  return SmartParseOutputSchema.parse(parsed);
}
