'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';

export const dynamic = 'force-dynamic';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const supabase = createClient();

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const { error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) {
      setError(error.message);
      setLoading(false);
    } else {
      window.location.href = '/dashboard';
    }
  }

  async function handleGoogleLogin() {
    setGoogleLoading(true);
    setError(null);

    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=/dashboard`,
      },
    });

    if (error) {
      setError(error.message);
      setGoogleLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0f0f0f] px-4">
      <div className="w-full max-w-sm">
        <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-5 backdrop-blur-xl">
          <div className="mb-8 text-center">
            <h1 className="text-2xl font-bold text-white tracking-tight">FinanceOS</h1>
            <p className="mt-1 text-sm text-white/[0.4]">Sign in to your account</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label htmlFor="email" className="block text-[10px] font-normal uppercase tracking-[0.2em] text-white/[0.35] mb-1">
                Email
              </label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="block w-full bg-white/[0.03] border border-white/[0.08] rounded-none text-white placeholder:text-white/[0.3] focus:ring-2 focus:ring-white/[0.2] focus:border-white/[0.2] transition-all px-3 py-2 text-sm"
                placeholder="you@example.com"
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-[10px] font-normal uppercase tracking-[0.2em] text-white/[0.35] mb-1">
                Password
              </label>
              <input
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="block w-full bg-white/[0.03] border border-white/[0.08] rounded-none text-white placeholder:text-white/[0.3] focus:ring-2 focus:ring-white/[0.2] focus:border-white/[0.2] transition-all px-3 py-2 text-sm"
                placeholder="••••••••"
              />
            </div>

            {error && (
              <div className="rounded-none border border-[#ef4444]/20 bg-[#ef4444]/10 p-3 text-sm text-[#ef4444]">{error}</div>
            )}

            <button
              type="submit"
              disabled={loading || googleLoading}
              className="w-full bg-white text-black rounded-none font-semibold text-sm hover:bg-white/90 active:scale-[0.98] disabled:opacity-50 px-4 py-2.5 transition-all"
            >
              {loading ? 'Signing in...' : 'Sign in'}
            </button>
          </form>

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-white/[0.08]" />
            <span className="text-[10px] uppercase tracking-[0.2em] text-white/[0.3]">or</span>
            <div className="h-px flex-1 bg-white/[0.08]" />
          </div>

          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={loading || googleLoading}
            className="flex w-full items-center justify-center gap-2 rounded-none border border-white/[0.08] bg-white/[0.03] px-4 py-2.5 text-sm font-semibold text-white/[0.85] transition-all hover:border-white/[0.16] hover:bg-white/[0.06] active:scale-[0.98] disabled:opacity-50"
          >
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white text-xs font-bold text-[#0f0f0f]">
              G
            </span>
            {googleLoading ? 'Redirecting...' : 'Continue with Google'}
          </button>

          <p className="mt-6 text-center text-sm text-white/[0.4]">
            Don&apos;t have an account?{' '}
            <a href="/auth/signup" className="text-[#DA5427] hover:text-[#f26b42] font-medium">
              Sign up
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
