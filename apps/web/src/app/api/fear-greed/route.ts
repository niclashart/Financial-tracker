import { NextResponse } from 'next/server';
import { generateFearGreedIndex } from '@financeos/ai';

export async function POST() {
  try {
    const apiKey = process.env.DEEPSEEK_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: 'AI service not configured' },
        { status: 503 }
      );
    }

    const result = await generateFearGreedIndex(apiKey);
    return NextResponse.json(result);
  } catch (error) {
    console.error('Fear & Greed error:', error);

    if (error instanceof SyntaxError) {
      return NextResponse.json({ error: 'Invalid JSON in AI response' }, { status: 502 });
    }

    return NextResponse.json(
      { error: 'Failed to generate Fear & Greed Index' },
      { status: 500 }
    );
  }
}
