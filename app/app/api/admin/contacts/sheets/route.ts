import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

/**
 * POST /api/admin/contacts/sheets
 * Fetches a public Google Sheet as CSV data.
 * Requires authenticated admin session.
 *
 * Body: { url: string }
 * Returns: { csv: string } — raw CSV text for client-side parsing
 */
export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { url } = body as { url?: string };

    if (!url || typeof url !== 'string') {
      return NextResponse.json(
        { error: 'A Google Sheets URL is required' },
        { status: 400 }
      );
    }

    // Extract the sheet ID from various Google Sheets URL formats
    const sheetId = extractSheetId(url);
    if (!sheetId) {
      return NextResponse.json(
        {
          error:
            'Invalid Google Sheets URL. Please provide a URL like: https://docs.google.com/spreadsheets/d/SHEET_ID/...',
        },
        { status: 400 }
      );
    }

    // Fetch the sheet as CSV using the public export endpoint
    const exportUrl = `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=csv`;

    const response = await fetch(exportUrl, {
      headers: {
        'User-Agent': 'EcoExplores-ContactImporter/1.0',
      },
    });

    if (!response.ok) {
      if (response.status === 404) {
        return NextResponse.json(
          { error: 'Google Sheet not found. Please check the URL and try again.' },
          { status: 404 }
        );
      }
      if (response.status === 403 || response.status === 401) {
        return NextResponse.json(
          {
            error:
              'Unable to access this Google Sheet. Make sure the sheet is set to "Anyone with the link can view".',
          },
          { status: 403 }
        );
      }
      return NextResponse.json(
        { error: `Failed to fetch Google Sheet (HTTP ${response.status})` },
        { status: 502 }
      );
    }

    const csv = await response.text();

    if (!csv || csv.trim().length === 0) {
      return NextResponse.json(
        { error: 'The Google Sheet appears to be empty.' },
        { status: 422 }
      );
    }

    return NextResponse.json({ csv });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json(
      { error: `Failed to fetch Google Sheet: ${message}` },
      { status: 500 }
    );
  }
}

/**
 * Extracts the Google Sheets ID from various URL formats:
 * - https://docs.google.com/spreadsheets/d/SHEET_ID/edit
 * - https://docs.google.com/spreadsheets/d/SHEET_ID/edit#gid=0
 * - https://docs.google.com/spreadsheets/d/SHEET_ID
 */
function extractSheetId(url: string): string | null {
  try {
    // Match the sheet ID from the URL path
    const match = url.match(
      /\/spreadsheets\/d\/([a-zA-Z0-9_-]+)/
    );
    return match?.[1] ?? null;
  } catch {
    return null;
  }
}
