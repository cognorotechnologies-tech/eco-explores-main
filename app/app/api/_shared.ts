import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase';

export function getServerClient() {
  const client = createSupabaseServerClient();
  if (!client) {
    return {
      client: null,
      response: NextResponse.json(
        { error: 'Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to .env.local.' },
        { status: 503 }
      )
    };
  }

  return { client, response: null };
}

export function errorResponse(error: unknown, fallback = 'Supabase request failed') {
  const message = error instanceof Error ? error.message : fallback;
  return NextResponse.json({ error: message }, { status: 500 });
}
