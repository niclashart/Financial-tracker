import type { NewsArticle } from '@financeos/core';

interface PortfolioNewsProps {
  articles: NewsArticle[];
  locale?: string;
  title?: string;
  emptyText?: string;
  showTicker?: boolean;
}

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

export function PortfolioNews({
  articles,
  locale = 'en',
  title,
  emptyText,
  showTicker = true,
}: PortfolioNewsProps) {
  const heading = title ?? (locale === 'de' ? 'News fuer deine Holdings' : 'News for your holdings');
  const noArticles = emptyText ?? (locale === 'de' ? 'Keine aktuellen News gefunden.' : 'No recent news found.');

  return (
    <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-5 backdrop-blur-xl">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold text-white/[0.9]">{heading}</h3>
        {articles.length > 0 && (
          <span className="rounded-full border border-white/[0.08] px-2 py-0.5 text-[10px] font-medium text-white/[0.45]">
            {articles.length}
          </span>
        )}
      </div>

      {articles.length === 0 ? (
        <p className="text-xs text-white/[0.4]">{noArticles}</p>
      ) : (
        <div className="space-y-2">
          {articles.map((article) => {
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
                    {showTicker && (
                      <span className="rounded-full bg-[#DA5427]/10 px-2 py-0.5 text-[10px] font-semibold text-[#DA5427]">
                        {article.ticker}
                      </span>
                    )}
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
