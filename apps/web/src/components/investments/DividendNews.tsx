'use client';

import { useState, useEffect } from 'react';
import type { NewsArticle } from '@financeos/core';

interface DividendNewsProps {
  tickers: string[];
  heldTickers?: string[];
  locale?: string;
}

type Filter = 'all' | 'portfolio' | 'ex-dates' | 'up-down';

function formatPublishedAt(value: string, locale: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;

  return new Intl.DateTimeFormat(locale === 'de' ? 'de-DE' : 'en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

function matchesFilter(article: NewsArticle, filter: Filter, heldTickerSet: Set<string>): boolean {
  const title = article.title.toLowerCase();
  const articleTickers = [
    article.ticker,
    ...(article.relatedTickers ?? []),
  ].map((ticker) => ticker.toUpperCase());

  switch (filter) {
    case 'all':
      return true;
    case 'portfolio':
      return articleTickers.some((ticker) => heldTickerSet.has(ticker));
    case 'ex-dates':
      return title.includes('ex-dividend') || title.includes('ex-div') || title.includes('record date');
    case 'up-down':
      return (
        title.includes('increase') ||
        title.includes('raise') ||
        title.includes('boost') ||
        title.includes('cut') ||
        title.includes('reduce') ||
        title.includes('suspend')
      );
    default:
      return true;
  }
}

const filterLabels: Record<Filter, { en: string; de: string }> = {
  all: { en: 'All', de: 'Alle' },
  portfolio: { en: 'Portfolio', de: 'Portfolio' },
  'ex-dates': { en: 'Ex-Dates', de: 'Ex-Dates' },
  'up-down': { en: 'Up/Down', de: 'Hoch/Runter' },
};

export function DividendNews({ tickers, heldTickers = [], locale = 'en' }: DividendNewsProps) {
  const [articles, setArticles] = useState<NewsArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState<Filter>('all');

  useEffect(() => {
    async function fetchDividendNews() {
      if (tickers.length === 0) {
        setArticles([]);
        setLoading(false);
        return;
      }

      try {
        const response = await fetch(`/api/stock/dividend/news?tickers=${tickers.join(',')}`);
        const data = (await response.json()) as NewsArticle[];
        setArticles(data);
      } catch {
        setArticles([]);
      } finally {
        setLoading(false);
      }
    }

    fetchDividendNews();
  }, [tickers]);

  const heldTickerSet = new Set(heldTickers.map((ticker) => ticker.toUpperCase()));
  const filteredArticles = articles.filter((article) => matchesFilter(article, activeFilter, heldTickerSet));

  const heading = locale === 'de' ? 'Dividenden-News' : 'Dividend News';
  const noArticles = locale === 'de' ? 'Keine Dividenden-News gefunden.' : 'No dividend news found.';

  return (
    <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-5 backdrop-blur-xl">
      <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h3 className="text-sm font-semibold text-white/[0.9]">{heading}</h3>

        <div className="flex items-center gap-2">
          {articles.length > 0 && (
            <span className="rounded-full border border-white/[0.08] px-2 py-0.5 text-[10px] font-medium text-white/[0.45]">
              {filteredArticles.length}
            </span>
          )}

          <div className="flex gap-1.5">
            {(Object.keys(filterLabels) as Filter[]).map((filter) => (
              <button
                key={filter}
                onClick={() => setActiveFilter(filter)}
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-medium transition ${
                  activeFilter === filter
                    ? 'bg-white/[0.08] text-white/[0.9]'
                    : 'text-white/[0.45] hover:text-white/[0.7]'
                }`}
              >
                {filterLabels[filter][locale as 'en' | 'de']}
              </button>
            ))}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-8">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-white/[0.1] border-t-white/[0.5]" />
        </div>
      ) : filteredArticles.length === 0 ? (
        <p className="text-xs text-white/[0.4]">{noArticles}</p>
      ) : (
        <div className="space-y-2">
          {filteredArticles.map((article) => {
            const publishedAt = formatPublishedAt(article.publishedAt, locale);

            return (
              <a
                key={`${article.id}-${article.ticker}`}
                href={article.url}
                target="_blank"
                rel="noreferrer"
                className="group grid grid-cols-[1fr_auto] gap-3 rounded-md border border-white/[0.06] p-3 transition hover:border-[#DA5427]/30 hover:bg-white/[0.02]"
              >
                <div className="min-w-0">
                  <div className="mb-1 flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full bg-[#DA5427]/10 px-2 py-0.5 text-[10px] font-semibold text-[#DA5427]">
                      {article.ticker}
                    </span>
                    <span className="text-[10px] text-white/[0.45]">{article.publisher}</span>
                    {publishedAt && <span className="text-[10px] text-white/[0.3]">{publishedAt}</span>}
                  </div>
                  <p className="line-clamp-2 text-xs font-medium leading-5 text-white/[0.85] group-hover:text-white">
                    {article.title}
                  </p>
                </div>

                {article.imageUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={article.imageUrl}
                    alt=""
                    className="h-14 w-20 rounded-md object-cover opacity-80"
                    loading="lazy"
                  />
                )}
              </a>
            );
          })}
        </div>
      )}
    </div>
  );
}
