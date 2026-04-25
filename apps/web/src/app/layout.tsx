import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'FinanceOS — Unified Financial Tracker',
  description: 'Track spending, investments, and insurance in one place',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[var(--background)]">{children}</body>
    </html>
  );
}
