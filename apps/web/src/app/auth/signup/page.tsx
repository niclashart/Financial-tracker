'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';

export const dynamic = 'force-dynamic';

export default function SignupPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const supabase = createClient();

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const { error } = await supabase.auth.signUp({ email, password });

    if (error) {
      setError(error.message);
      setLoading(false);
    } else {
      setSuccess(true);
      setLoading(false);
    }
  }

  if (success) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0f0f0f] px-4">
        <div className="w-full max-w-sm rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-5 backdrop-blur-xl text-center">
          <h1 className="text-2xl font-bold text-white tracking-tight">Prüfe deine E-Mails</h1>
          <p className="mt-2 text-sm text-white/[0.4]">
            Wir haben dir einen Bestätigungslink geschickt. Bitte öffne ihn, um dein Konto zu aktivieren.
          </p>
          <a href="/auth/login" className="mt-4 inline-block text-sm text-[#DA5427] hover:text-[#f26b42] font-medium">
            Zurück zur Anmeldung
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0f0f0f] px-4">
      <div className="w-full max-w-sm">
        <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-5 backdrop-blur-xl">
          <div className="mb-8 text-center">
            <h1 className="text-2xl font-bold text-white tracking-tight">FinanceOS</h1>
            <p className="mt-1 text-sm text-white/[0.4]">Konto erstellen</p>
          </div>

          <form onSubmit={handleSignup} className="space-y-4">
            <div>
              <label htmlFor="email" className="block text-[10px] font-normal uppercase tracking-[0.2em] text-white/[0.35] mb-1">
                E-Mail
              </label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="block w-full bg-white/[0.03] border border-white/[0.08] rounded-none text-white placeholder:text-white/[0.3] focus:ring-2 focus:ring-white/[0.2] focus:border-white/[0.2] transition-all px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-[10px] font-normal uppercase tracking-[0.2em] text-white/[0.35] mb-1">
                Passwort
              </label>
              <input
                id="password"
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="block w-full bg-white/[0.03] border border-white/[0.08] rounded-none text-white placeholder:text-white/[0.3] focus:ring-2 focus:ring-white/[0.2] focus:border-white/[0.2] transition-all px-3 py-2 text-sm"
              />
            </div>

            {error && (
              <div className="rounded-none border border-[#ef4444]/20 bg-[#ef4444]/10 p-3 text-sm text-[#ef4444]">{error}</div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-white text-black rounded-none font-semibold text-sm hover:bg-white/90 active:scale-[0.98] disabled:opacity-50 px-4 py-2.5 transition-all"
            >
              {loading ? 'Konto wird erstellt...' : 'Konto erstellen'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-white/[0.4]">
            Schon ein Konto?{' '}
            <a href="/auth/login" className="text-[#DA5427] hover:text-[#f26b42] font-medium">
              Anmelden
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
