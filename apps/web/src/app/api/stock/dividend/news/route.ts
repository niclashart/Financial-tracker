import { NextResponse } from 'next/server';
import { getNews } from '@/lib/yahoo-finance';
import type { NewsArticle } from '@financeos/core';

const DIVIDEND_KEYWORDS = [
  'dividend',
  'yield',
  'payout',
  'ex-dividend',
  'distribution',
  'quarterly cash',
  'special dividend',
  'dividend increase',
  'dividend cut',
];

function isDividendRelated(title: string): boolean {
  const lower = title.toLowerCase();
  return DIVIDEND_KEYWORDS.some((kw) => lower.includes(kw));
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const tickersParam = searchParams.get('tickers');

    if (!tickersParam) {
      return NextResponse.json([], { status: 400 });
    }

    const tickers = tickersParam.split(',').map((t) => t.trim()).filter(Boolean);

    if (tickers.length === 0) {
      return NextResponse.json([]);
    }

    // Fetch news for each ticker
    const newsPromises = tickers.map((ticker) => getNews(ticker, 10));
    const allNews = await Promise.all(newsPromises);

    // Flatten array and filter for dividend-related articles
    const dividendNews = allNews
      .flat()
      .filter((article) => isDividendRelated(article.title));

    // Deduplicate by URL
    const seenUrls = new Set<string>();
    const uniqueNews = dividendNews.filter((article) => {
      if (seenUrls.has(article.url)) {
        return false;
      }
      seenUrls.add(article.url);
      return true;
    });

    // Sort by date desc
    uniqueNews.sort((a, b) => {
      const dateA = new Date(a.publishedAt).getTime();
      const dateB = new Date(b.publishedAt).getTime();
      return dateB - dateA;
    });

    // Return top 30
    return NextResponse.json(uniqueNews.slice(0, 30));
  } catch {
    return NextResponse.json([], { status: 500 });
  }
}
