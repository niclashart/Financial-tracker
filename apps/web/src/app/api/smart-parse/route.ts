import { NextRequest, NextResponse } from 'next/server';
import { smartParse, SmartParseInputSchema } from '@financeos/ai';
import { guardAiRequest } from '@/lib/ai-guard';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const input = body.input;

    // Validate input
    const validatedInput = SmartParseInputSchema.safeParse(input);
    if (!validatedInput.success) {
      return NextResponse.json(
        { error: 'Invalid input: ' + validatedInput.error.issues.map((i) => i.message).join(', ') },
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

    const result = await smartParse(validatedInput.data, apiKey);
    return NextResponse.json(result);
  } catch (error) {
    console.error('Smart Parse error:', error);

    if (error instanceof SyntaxError) {
      return NextResponse.json({ error: 'Invalid JSON in AI response' }, { status: 502 });
    }

    return NextResponse.json(
      { error: 'Failed to parse transaction' },
      { status: 500 }
    );
  }
}
