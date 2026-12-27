import { NextResponse } from 'next/server';
import { generateFearGreedIndex } from '@financeos/ai';
import type { FearGreedOutput } from '@financeos/ai';
import { guardAiRequest } from '@/lib/ai-guard';

type CachedFearGreedResult = {
  key: string;
  data?: FearGreedOutput;
  promise?: Promise<FearGreedOutput>;
};

let cache: CachedFearGreedResult | null = null;

function getDailyCacheKey() {
  return new Date().toISOString().split('T')[0];
}

export async function POST() {
  try {
    const apiKey = process.env.DEEPSEEK_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: 'AI service not configured' },
        { status: 503 }
      );
    }

    const cacheKey = getDailyCacheKey();
    if (cache?.key === cacheKey && cache.data) {
      return NextResponse.json(cache.data);
    }

    if (cache?.key !== cacheKey) {
      cache = null;
    }

    if (!cache?.promise) {
      const denied = await guardAiRequest();
      if (denied) return denied;
    }

    const pending = cache?.promise ?? generateFearGreedIndex(apiKey);
    cache = { key: cacheKey, promise: pending };

    const result = await pending;
    cache = { key: cacheKey, data: result };

    return NextResponse.json(result);
  } catch (error) {
    console.error('Fear & Greed error:', error);
    cache = null;

    if (error instanceof SyntaxError) {
      return NextResponse.json({ error: 'Invalid JSON in AI response' }, { status: 502 });
    }

    return NextResponse.json(
      { error: 'Failed to generate Fear & Greed Index' },
      { status: 500 }
    );
  }
}
