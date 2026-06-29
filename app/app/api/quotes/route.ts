import { NextResponse, after } from 'next/server';
import { getServerClient } from '../_shared';
import { quoteFromRow, quoteToRow } from '@/lib/supabase-mappers';
import { dispatchWebhooks } from '@/lib/webhooks/dispatcher';
import type { WebhookPayload, WebhookTarget } from '@/lib/types';

export async function GET() {
  const { client, response } = getServerClient();
  if (!client) return response;

  const { data, error } = await client
    .from('quote_requests')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('GET /api/quotes error:', error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ data: (data ?? []).map(quoteFromRow) });
}

export async function POST(request: Request) {
  const { client, response } = getServerClient();
  if (!client) {
    console.error('POST /api/quotes: No Supabase client');
    return response;
  }

  try {
    const body = await request.json();
    const canReturnInsertedRow = Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);

    if (canReturnInsertedRow) {
      const { data, error } = await client
        .from('quote_requests')
        .insert(quoteToRow(body))
        .select()
        .single();

      if (error) {
        console.error('POST /api/quotes insert error:', error.code, error.message);
        return NextResponse.json({ error: error.message }, { status: 500 });
      }

      const insertedQuote = quoteFromRow(data);

      // Dispatch webhooks after the response is sent (non-blocking)
      after(async () => {
        const targets: WebhookTarget[] = [];

        // n8n webhook
        if (process.env.N8N_WEBHOOK_URL) {
          targets.push({
            type: 'n8n',
            url: process.env.N8N_WEBHOOK_URL,
            authHeader: process.env.N8N_WEBHOOK_SECRET
              ? `Bearer ${process.env.N8N_WEBHOOK_SECRET}`
              : undefined,
          });
        }

        // WATI WhatsApp
        if (process.env.WATI_API_ENDPOINT && process.env.WATI_API_TOKEN) {
          targets.push({
            type: 'wati',
            url: process.env.WATI_API_ENDPOINT,
            authHeader: `Bearer ${process.env.WATI_API_TOKEN}`,
          });
        }

        // Brevo email
        if (process.env.BREVO_API_KEY) {
          targets.push({
            type: 'brevo',
            url: 'https://api.brevo.com/v3/smtp/email',
            authHeader: `api-key ${process.env.BREVO_API_KEY}`,
          });
        }

        if (targets.length > 0) {
          const payload: WebhookPayload = {
            quoteId: insertedQuote.id,
            fullName: insertedQuote.fullName,
            phone: insertedQuote.phone,
            destination: insertedQuote.destination,
            travelMonth: insertedQuote.travelMonth,
            groupSize: insertedQuote.groupSize,
          };
          await dispatchWebhooks(payload, targets);
        }
      });

      return NextResponse.json({ data: insertedQuote }, { status: 201 });
    }

    const { error } = await client.from('quote_requests').insert(quoteToRow(body));

    if (error) {
      console.error('POST /api/quotes insert error (no select):', error.code, error.message);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Dispatch webhooks for the non-select path using the submitted body data
    after(async () => {
      const targets: WebhookTarget[] = [];

      // n8n webhook
      if (process.env.N8N_WEBHOOK_URL) {
        targets.push({
          type: 'n8n',
          url: process.env.N8N_WEBHOOK_URL,
          authHeader: process.env.N8N_WEBHOOK_SECRET
            ? `Bearer ${process.env.N8N_WEBHOOK_SECRET}`
            : undefined,
        });
      }

      // WATI WhatsApp
      if (process.env.WATI_API_ENDPOINT && process.env.WATI_API_TOKEN) {
        targets.push({
          type: 'wati',
          url: process.env.WATI_API_ENDPOINT,
          authHeader: `Bearer ${process.env.WATI_API_TOKEN}`,
        });
      }

      // Brevo email
      if (process.env.BREVO_API_KEY) {
        targets.push({
          type: 'brevo',
          url: 'https://api.brevo.com/v3/smtp/email',
          authHeader: `api-key ${process.env.BREVO_API_KEY}`,
        });
      }

      if (targets.length > 0) {
        const payload: WebhookPayload = {
          quoteId: body.id ?? 'unknown',
          fullName: body.fullName ?? '',
          phone: body.phone ?? '',
          destination: body.destination ?? '',
          travelMonth: body.travelMonth ?? '',
          groupSize: body.groupSize ?? 0,
        };
        await dispatchWebhooks(payload, targets);
      }
    });

    return NextResponse.json({ data: body }, { status: 201 });
  } catch (err) {
    console.error('POST /api/quotes exception:', err);
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
