import aristocratsData from '../../../../data/dividend-aristocrats.json';
import kingsData from '../../../../data/dividend-kings.json';

/** All companies in these lists are listed in the US. */
export const MARKET_CURRENCY = 'USD';

export const HIGH_YIELD_TICKERS = [
  'ARCC', 'AGNC', 'NLY', 'HTGC', 'MAIN', 'EPR',
  'O', 'STAG', 'LTC', 'NNN', 'EPD', 'MPLX',
  'ET', 'PBA', 'MO', 'T', 'VZ', 'ABBV',
  'KO', 'PEP', 'CVX', 'XOM', 'PFE', 'MRK',
  'GILD', 'AMGN', 'BMY', 'CL', 'KMB', 'GIS',
];

export const MARKET_DIVIDEND_COMPANIES = [
  ...aristocratsData,
  ...kingsData,
  ...HIGH_YIELD_TICKERS.map((ticker) => ({ ticker, name: ticker })),
].reduce((companies, company) => {
  const ticker = company.ticker.toUpperCase();
  if (!companies.some((c) => c.ticker === ticker)) {
    companies.push({ ticker, name: company.name });
  }
  return companies;
}, [] as { ticker: string; name: string }[]);
