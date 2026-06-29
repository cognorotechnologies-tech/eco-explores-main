export type IntegrationResult = {
  ok: boolean;
  provider: 'wati' | 'brevo' | 'calcom' | 'mautic' | 'n8n' | 'plausible';
  mode: 'configured' | 'stub';
  message: string;
};

function result(provider: IntegrationResult['provider'], configured: boolean): IntegrationResult {
  return {
    ok: true,
    provider,
    mode: configured ? 'configured' : 'stub',
    message: configured
      ? `${provider} credentials are present; wire the production call in this service wrapper.`
      : `${provider} is running in local-first stub mode.`
  };
}

export const integrations = {
  notifyWati: async () => result('wati', Boolean(process.env.WATI_API_ENDPOINT && process.env.WATI_API_TOKEN)),
  sendBrevoEmail: async () => result('brevo', Boolean(process.env.BREVO_API_KEY)),
  syncMautic: async () => result('mautic', Boolean(process.env.MAUTIC_BASE_URL)),
  triggerN8n: async () => result('n8n', Boolean(process.env.N8N_WEBHOOK_URL)),
  plausibleMode: () => result('plausible', Boolean(process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN)),
  calcomMode: () => result('calcom', Boolean(process.env.CALCOM_EMBED_URL))
};
