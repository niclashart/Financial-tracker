export interface SubscriptionPreset {
  name: string;
  domain: string;
  defaultAmount: number;
  period: 'weekly' | 'monthly' | 'yearly';
  category: string;
}

export const SUBSCRIPTION_PRESETS: SubscriptionPreset[] = [
  { name: 'Netflix', domain: 'netflix.com', defaultAmount: 12.99, period: 'monthly', category: 'Entertainment' },
  { name: 'Spotify', domain: 'spotify.com', defaultAmount: 10.99, period: 'monthly', category: 'Entertainment' },
  { name: 'Apple Music', domain: 'music.apple.com', defaultAmount: 10.99, period: 'monthly', category: 'Entertainment' },
  { name: 'YouTube Premium', domain: 'youtube.com', defaultAmount: 13.99, period: 'monthly', category: 'Entertainment' },
  { name: 'Disney+', domain: 'disneyplus.com', defaultAmount: 8.99, period: 'monthly', category: 'Entertainment' },
  { name: 'Amazon Prime', domain: 'amazon.com', defaultAmount: 8.99, period: 'monthly', category: 'Shopping' },
  { name: 'iCloud+', domain: 'icloud.com', defaultAmount: 0.99, period: 'monthly', category: 'Cloud Storage' },
  { name: 'Google One', domain: 'one.google.com', defaultAmount: 1.99, period: 'monthly', category: 'Cloud Storage' },
  { name: 'Dropbox', domain: 'dropbox.com', defaultAmount: 11.99, period: 'monthly', category: 'Cloud Storage' },
  { name: 'ChatGPT Plus', domain: 'chatgpt.com', defaultAmount: 20.00, period: 'monthly', category: 'AI Tools' },
  { name: 'Claude Pro', domain: 'claude.ai', defaultAmount: 18.00, period: 'monthly', category: 'AI Tools' },
  { name: 'Microsoft 365', domain: 'microsoft.com', defaultAmount: 9.99, period: 'monthly', category: 'Productivity' },
  { name: 'Adobe Creative Cloud', domain: 'adobe.com', defaultAmount: 54.99, period: 'monthly', category: 'Productivity' },
  { name: 'Figma', domain: 'figma.com', defaultAmount: 12.00, period: 'monthly', category: 'Productivity' },
  { name: 'GitHub Copilot', domain: 'github.com', defaultAmount: 10.00, period: 'monthly', category: 'Development' },
  { name: 'Notion', domain: 'notion.so', defaultAmount: 8.00, period: 'monthly', category: 'Productivity' },
  { name: 'Tidal', domain: 'tidal.com', defaultAmount: 10.99, period: 'monthly', category: 'Entertainment' },
  { name: 'Deezer', domain: 'deezer.com', defaultAmount: 10.99, period: 'monthly', category: 'Entertainment' },
  { name: 'Dazn', domain: 'dazn.com', defaultAmount: 13.99, period: 'monthly', category: 'Entertainment' },
  { name: 'Warp+ VPN', domain: 'cloudflare.com', defaultAmount: 4.99, period: 'monthly', category: 'Utilities' },
];
