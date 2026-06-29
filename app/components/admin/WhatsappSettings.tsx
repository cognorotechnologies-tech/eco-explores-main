export function WhatsappSettings() {
  const configured = Boolean(process.env.WATI_API_ENDPOINT && process.env.WATI_API_TOKEN);
  return (
    <div>
      <span className="eyebrow">WhatsApp settings</span>
      <h1 className="mt-2 font-display text-display-sm text-forest">WATI integration placeholder</h1>
      <div className="card mt-8 p-7">
        <div className={`inline-flex rounded-btn px-3 py-1 font-mono text-[10px] uppercase tracking-[0.14em] ${configured ? 'bg-teal/10 text-teal' : 'bg-gold/15 text-forest'}`}>
          {configured ? 'Configured' : 'Stub mode'}
        </div>
        <p className="mt-5 max-w-2xl leading-8 text-trail">Add `WATI_API_ENDPOINT` and `WATI_API_TOKEN` in `.env.local`. The service wrapper in `lib/integrations.ts` is ready for the production API call once credentials are available.</p>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <label><span className="label">API Endpoint</span><input className="field" value={process.env.WATI_API_ENDPOINT || ''} readOnly placeholder="Not configured" /></label>
          <label><span className="label">API Token</span><input className="field" value={process.env.WATI_API_TOKEN ? 'Configured in env' : ''} readOnly placeholder="Not configured" /></label>
        </div>
      </div>
    </div>
  );
}
