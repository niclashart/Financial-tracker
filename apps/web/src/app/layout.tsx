import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, JetBrains_Mono, Instrument_Serif } from 'next/font/google';
import './globals.css';

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-sans',
  weight: ['300', '400', '500', '600', '700', '800'],
});

const mono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  weight: ['300', '400', '500'],
});

const serif = Instrument_Serif({
  subsets: ['latin'],
  variable: '--font-serif',
  style: ['normal', 'italic'],
  weight: '400',
});

export const metadata: Metadata = {
  title: 'FinanceOS: Persönlicher Finanz-Tracker',
  description: 'Track spending, investments, and insurance in one place',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="de">
      <body className={`${jakarta.variable} ${mono.variable} ${serif.variable} font-sans min-h-screen bg-[#0a0a0a] antialiased noise-overlay`}>
        {children}
      </body>
    </html>
  );
}
