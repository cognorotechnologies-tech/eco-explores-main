'use client';

import { useState, FormEvent } from 'react';

/** Validate email: local-part@domain where domain has at least one dot and TLD ≥2 chars */
export function isValidEmail(email: string): boolean {
  const pattern = /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/;
  return pattern.test(email);
}

type FormState = 'idle' | 'loading' | 'success' | 'error';

export function NewsletterCapture() {
  const [email, setEmail] = useState('');
  const [formState, setFormState] = useState<FormState>('idle');
  const [validationError, setValidationError] = useState('');

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setValidationError('');

    // Client-side email validation
    if (!isValidEmail(email)) {
      setValidationError('Please enter a valid email address.');
      return;
    }

    setFormState('loading');

    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          page_url: typeof window !== 'undefined' ? window.location.href : '',
        }),
      });

      if (res.ok) {
        setFormState('success');
      } else {
        setFormState('error');
      }
    } catch {
      setFormState('error');
    }
  }

  if (formState === 'success') {
    return (
      <div className="bg-green-50 border border-green-200 rounded-lg p-6 text-center">
        <p className="text-green-800 font-medium">
          🎉 You&apos;re subscribed! Check your inbox for the Seasonal Himalayan Guide.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-gradient-to-br from-green-50 to-emerald-50 border border-green-200 rounded-lg p-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-1">
        Get our Seasonal Himalayan Guide
      </h3>
      <p className="text-sm text-gray-600 mb-4">
        Free tips on the best times to visit each region.
      </p>

      <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2">
        <div className="flex-1">
          <input
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (validationError) setValidationError('');
            }}
            placeholder="your@email.com"
            className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
            aria-label="Email address"
            disabled={formState === 'loading'}
          />
          {validationError && (
            <p className="text-red-600 text-xs mt-1" role="alert">
              {validationError}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={formState === 'loading'}
          className="px-4 py-2 bg-green-700 text-white text-sm font-medium rounded-md hover:bg-green-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          {formState === 'loading' ? (
            <>
              <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              Subscribing...
            </>
          ) : (
            'Subscribe'
          )}
        </button>
      </form>

      {formState === 'error' && (
        <p className="text-red-600 text-sm mt-2" role="alert">
          Something went wrong. Please try again.
        </p>
      )}
    </div>
  );
}
