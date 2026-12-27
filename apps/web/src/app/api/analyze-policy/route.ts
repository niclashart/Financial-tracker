import { NextRequest, NextResponse } from 'next/server';
import { analyzePolicy, PolicyAnalyzerInputSchema } from '@financeos/ai';
import { guardAiRequest } from '@/lib/ai-guard';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const text = body.text;

    const validatedInput = PolicyAnalyzerInputSchema.safeParse(text);
    if (!validatedInput.success) {
      return NextResponse.json(
        { error: 'Invalid input: text must be between 10 and 50,000 characters' },
        { status: 400 }
      );
    }

    const apiKey = process.env.DEEPSEEK_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: 'AI service not configured' },
        { status: 503 }
      );
    }

    const denied = await guardAiRequest();
    if (denied) return denied;

    const result = await analyzePolicy(validatedInput.data, apiKey);
    return NextResponse.json(result);
  } catch (error) {
    console.error('Policy Analyzer error:', error);

    if (error instanceof SyntaxError) {
      return NextResponse.json({ error: 'Invalid JSON in AI response' }, { status: 502 });
    }

    return NextResponse.json(
      { error: 'Failed to analyze policy' },
      { status: 500 }
    );
  }
}
