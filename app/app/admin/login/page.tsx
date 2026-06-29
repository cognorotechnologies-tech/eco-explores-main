'use client';

import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { createClient } from '@/lib/supabase/browser';

const MAX_ATTEMPTS = 5;

export default function LoginPage() {
  return (
    <Suspense fallback={<LoginSkeleton />}>
      <LoginForm />
    </Suspense>
  );
}

function LoginSkeleton() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-cream px-4">
      <div className="w-full max-w-[420px] bg-white shadow-card rounded-card p-10 animate-pulse">
        <div className="h-8 bg-mist rounded w-48 mx-auto mb-2" />
        <div className="h-4 bg-mist rounded w-24 mx-auto mb-8" />
        <div className="space-y-5">
          <div className="h-12 bg-mist rounded" />
          <div className="h-12 bg-mist rounded" />
          <div className="h-12 bg-mist rounded" />
        </div>
      </div>
    </div>
  );
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get('next') || '/admin';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [locked, setLocked] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');

    if (locked) {
      setError('Account temporarily locked. Try again in 15 minutes.');
      return;
    }

    setLoading(true);

    const supabase = createClient();
    const { error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (authError) {
      const newAttempts = attempts + 1;
      setAttempts(newAttempts);

      if (newAttempts >= MAX_ATTEMPTS) {
        setLocked(true);
        setError('Account temporarily locked. Try again in 15 minutes.');
      } else {
        setError('Invalid email or password');
      }

      setLoading(false);
      return;
    }

    router.push(next);
    router.refresh();
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-cream px-4">
      <div className="w-full max-w-[420px] bg-white shadow-card rounded-card p-10">
        {/* Logo / Wordmark */}
        <div className="text-center mb-8">
          <h1 className="font-display text-display-sm text-forest">EcoExplores</h1>
          <p className="font-body text-body-sm text-trail mt-1">Admin Portal</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Email Field */}
          <div>
            <label
              htmlFor="email"
              className="block font-mono text-[11px] uppercase tracking-[0.2em] text-trail mb-2"
            >
              Email
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
              className="w-full border-[1.5px] border-forest/15 rounded-btn px-4 py-3 font-body text-body-md text-forest placeholder:text-trail/50 focus:outline-none focus:border-teal transition-colors"
              placeholder="you@example.com"
            />
          </div>

          {/* Password Field */}
          <div>
            <label
              htmlFor="password"
              className="block font-mono text-[11px] uppercase tracking-[0.2em] text-trail mb-2"
            >
              Password
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
              className="w-full border-[1.5px] border-forest/15 rounded-btn px-4 py-3 font-body text-body-md text-forest placeholder:text-trail/50 focus:outline-none focus:border-teal transition-colors"
              placeholder="••••••••"
            />
          </div>

          {/* Error Message */}
          {error && (
            <p className="text-sm text-red-600 text-center" role="alert">
              {error}
            </p>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading || locked}
            className="w-full bg-forest text-white font-body font-bold text-body-md py-3 px-6 rounded-btn hover:bg-forest/90 focus:outline-none focus:ring-2 focus:ring-teal focus:ring-offset-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  );
}
