'use client';

import { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { trackEvent } from '@/lib/analytics/track-event';

export function ConsultationForm() {
  const [done, setDone] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ name: '', phone: '', dream: '' });

  if (done) {
    return (
      <div className="rounded-card bg-teal/10 p-6 text-forest">
        <CheckCircle2 />
        <h3 className="mt-3 font-display text-2xl">Consultation request received!</h3>
        <p className="mt-2 text-sm leading-6">We&apos;ll call you within 4 hours to discuss your dream trip.</p>
      </div>
    );
  }

  return (
    <form
      className="grid gap-4"
      onSubmit={async (event) => {
        event.preventDefault();
        setSaving(true);
        try {
          const res = await fetch('/api/consultation', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              name: form.name,
              phone: form.phone,
              dreamTrip: form.dream,
            }),
          });
          if (!res.ok) throw new Error('Submission failed');
          setForm({ name: '', phone: '', dream: '' });
          setDone(true);
          trackEvent('consultation_booked');
        } catch {
          // Silently fail — form stays visible for retry
        } finally {
          setSaving(false);
        }
      }}
    >
      <label><span className="label">Name</span><input className="field" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
      <label><span className="label">WhatsApp</span><input className="field" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></label>
      <label><span className="label">Dream Trip</span><textarea className="field min-h-28" value={form.dream} onChange={(e) => setForm({ ...form, dream: e.target.value })} /></label>
      <button className="btn-primary w-full" disabled={saving}>{saving ? 'Saving...' : 'Request Free Consultation'}</button>
    </form>
  );
}
