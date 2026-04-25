import OpenAI from 'openai';
import { PolicyAnalyzerOutputSchema, type PolicyAnalyzerOutput } from './schemas';

const SYSTEM_PROMPT = `You are an insurance policy document analyzer. Extract structured data from insurance policy text.

Rules:
- Extract the provider/insurer name, policy type, coverage limits, premiums, deductibles, and exclusions
- Identify the policy type as one of: health, auto, home, life, umbrella, disability, travel
- All monetary values should be numbers (no currency symbols)
- Premium should be the monthly amount (convert annual premiums by dividing by 12)
- List all exclusions you can find as an array of strings
- Provide a clear plain-English summary of the policy
- If a value cannot be determined, use null
- Always respond with valid JSON matching the output schema`;

export async function analyzePolicy(
  policyText: string,
  apiKey: string
): Promise<PolicyAnalyzerOutput> {
  const client = new OpenAI({ apiKey, baseURL: 'https://api.deepseek.com' });

  const response = await client.chat.completions.create({
    model: 'deepseek-chat',
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      {
        role: 'user',
        content: `Analyze this insurance policy text and extract the key information:\n\n${policyText}`,
      },
    ],
    response_format: { type: 'json_object' },
    temperature: 0.1,
    max_tokens: 1000,
  });

  const content = response.choices[0]?.message?.content;
  if (!content) {
    throw new Error('No response from AI');
  }

  const parsed = JSON.parse(content);
  return PolicyAnalyzerOutputSchema.parse(parsed);
}
