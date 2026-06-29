import { NextRequest, NextResponse } from 'next/server';
import { getServerClient } from '../_shared';

/** Validate email: local-part@domain where domain has at least one dot and TLD ≥2 chars */
function isValidEmail(email: string): boolean {
  const pattern = /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/;
  return pattern.test(email);
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, page_url } = body;

    // Server-side email validation
    if (!email || typeof email !== 'string' || !isValidEmail(email.trim())) {
      return NextResponse.json(
        { error: 'Invalid email address.' },
        { status: 400 }
      );
    }

    const trimmedEmail = email.trim().slice(0, 320);
    const trimmedPageUrl = typeof page_url === 'string' ? page_url.slice(0, 2048) : null;

    const { client, response } = getServerClient();
    if (!client) return response;

    const { error } = await client
      .from('newsletter_subscribers')
      .insert({
        email: trimmedEmail,
        page_url: trimmedPageUrl,
      });

    if (error) {
      // Handle unique constraint violation (duplicate email) — return 200 (idempotent)
      if (error.code === '23505') {
        return NextResponse.json({ success: true, message: 'Already subscribed.' });
      }

      console.error('Newsletter subscription error:', error);
      return NextResponse.json(
        { error: 'Subscription could not be completed. Please try again.' },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true, message: 'Subscribed successfully.' });
  } catch (err) {
    console.error('Newsletter API error:', err);
    return NextResponse.json(
      { error: 'Subscription could not be completed. Please try again.' },
      { status: 500 }
    );
  }
}
