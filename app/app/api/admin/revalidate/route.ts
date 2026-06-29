import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function POST(request: Request) {
  // Verify authenticated admin session
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json(
      { error: 'Unauthorized: valid admin session required' },
      { status: 401 }
    );
  }

  // Parse request body
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: 'Invalid JSON body' },
      { status: 400 }
    );
  }

  // Validate paths array exists and is an array
  const { paths } = body as { paths?: unknown };

  if (!Array.isArray(paths)) {
    return NextResponse.json(
      { error: 'Invalid input: paths must be an array' },
      { status: 400 }
    );
  }

  // Validate max 10 paths
  if (paths.length > 10) {
    return NextResponse.json(
      { error: 'Invalid input: maximum 10 paths allowed per request' },
      { status: 400 }
    );
  }

  // Process each path: validate and revalidate
  const revalidated: string[] = [];
  const errors: string[] = [];

  for (const path of paths) {
    if (typeof path !== 'string' || path.length === 0 || !path.startsWith('/')) {
      errors.push(
        typeof path === 'string'
          ? `Invalid path: "${path}" must be a non-empty string starting with /`
          : `Invalid path: must be a non-empty string starting with /`
      );
      continue;
    }

    try {
      revalidatePath(path);
      revalidated.push(path);
    } catch (err) {
      errors.push(`Failed to revalidate path: ${path}`);
    }
  }

  return NextResponse.json({ revalidated, errors });
}
