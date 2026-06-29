import { createAdminClient } from '@/lib/supabase/admin';
import type { WebhookPayload, WebhookTarget } from '@/lib/types';

/**
 * Dispatches webhook notifications to all configured targets in parallel.
 * Each target is delivered independently — one failure does not block others.
 */
export async function dispatchWebhooks(
  payload: WebhookPayload,
  targets: WebhookTarget[]
): Promise<void> {
  await Promise.allSettled(
    targets.map((target) => deliverWithRetry(target, payload))
  );
}

/**
 * Delivers a webhook payload to a single target with one retry after 30s on failure.
 * Logs failures to the activity_logs table.
 */
export async function deliverWithRetry(
  target: WebhookTarget,
  payload: WebhookPayload
): Promise<void> {
  const success = await deliver(target, payload);
  if (!success) {
    await logFailure(target, payload, 'retry_pending');
    // Wait 30 seconds before retrying
    await new Promise((resolve) => setTimeout(resolve, 30000));
    const retrySuccess = await deliver(target, payload);
    if (!retrySuccess) {
      await logFailure(target, payload, 'failed_permanent');
    }
  }
}

/**
 * Performs a single HTTP POST delivery attempt with a 10-second timeout.
 * Returns true if the target responded with a 2xx status.
 */
async function deliver(
  target: WebhookTarget,
  payload: WebhookPayload
): Promise<boolean> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (target.authHeader) {
      headers['Authorization'] = target.authHeader;
    }

    const response = await fetch(target.url, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    clearTimeout(timeout);
    return response.ok;
  } catch {
    return false;
  }
}

/**
 * Logs a webhook delivery failure to the activity_logs table.
 * Silently swallows logging errors to avoid breaking the dispatch flow.
 */
async function logFailure(
  target: WebhookTarget,
  payload: WebhookPayload,
  status: string
): Promise<void> {
  try {
    const supabase = createAdminClient();
    await supabase.from('activity_logs').insert({
      entity_type: 'webhook',
      entity_id: payload.quoteId,
      action: `webhook_${status}`,
      metadata: {
        targetType: target.type,
        targetUrl: target.url,
        timestamp: new Date().toISOString(),
      },
    });
  } catch {
    // Silently fail — logging errors must not break the webhook flow
  }
}
