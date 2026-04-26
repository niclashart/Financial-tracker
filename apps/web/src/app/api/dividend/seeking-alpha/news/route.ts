import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json({
    source: 'seeking_alpha',
    articles: [],
    message: 'Seeking Alpha integration not configured. Add SEEKING_ALPHA_API_KEY env variable.',
  });
}
