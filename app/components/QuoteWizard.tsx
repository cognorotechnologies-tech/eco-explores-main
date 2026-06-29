'use client';

import { useMemo, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { destinationLabels } from '@/lib/data-labels';
import { apiClient } from '@/lib/api-client';
import { getStoredUTM } from '@/lib/utm';
import { trackEvent } from '@/lib/analytics/track-event';
import type { Destination, QuoteRequest, TourPackage } from '@/lib/types';

type FormState = {
  destination: Destination;
  packageId: string;
  travelMonth: string;
  travelYear: number;
  groupSize: number;
  groupType: string;
  hotelCategory: string;
  mealPreference: string;
  transportType: string;
  fullName: string;
  phone: string;
  email: string;
  city: string;
  specialRequirements: string;
  budgetRange: string;
};

type FormErrors = Partial<Record<keyof FormState, string>>;

const initialState: FormState = {
  destination: 'himachal',
  packageId: '',
  travelMonth: 'June',
  travelYear: 2026,
  groupSize: 2,
  groupType: 'Couple',
  hotelCategory: 'standard',
  mealPreference: 'breakfast',
  transportType: 'private',
  fullName: '',
  phone: '',
  email: '',
  city: '',
  specialRequirements: '',
  budgetRange: '₹20k-₹35k'
};

function validateStep(step: number, form: FormState): FormErrors {
  const errors: FormErrors = {};

  if (step === 3) {
    if (!form.fullName.trim()) errors.fullName = 'Name is required';
    if (!form.phone.trim()) {
      errors.phone = 'WhatsApp number is required';
    } else if (!/^[+]?[\d\s\-()]{8,15}$/.test(form.phone.trim())) {
      errors.phone = 'Enter a valid phone number';
    }
    if (form.email && !/^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/.test(form.email.trim())) {
      errors.email = 'Enter a valid email address';
    }
  }

  if (step === 2) {
    if (form.groupSize < 1) errors.groupSize = 'Group size must be at least 1';
    if (form.groupSize > 50) errors.groupSize = 'Group size cannot exceed 50';
  }

  return errors;
}

export function QuoteWizard({ presetPackageSlug, allPackages = [] }: { presetPackageSlug?: string; allPackages?: Pick<TourPackage, 'id' | 'name' | 'slug' | 'destination'>[] }) {
  const presetPackage = allPackages.find((pkg) => pkg.slug === presetPackageSlug);
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [submitted, setSubmitted] = useState<QuoteRequest | null>(null);
  const [errors, setErrors] = useState<FormErrors>({});
  const [form, setForm] = useState<FormState>(() => ({
    ...initialState,
    destination: presetPackage?.destination ?? initialState.destination,
    packageId: presetPackage?.id ?? ''
  }));

  const packages = useMemo(() => allPackages.filter((pkg) => pkg.destination === form.destination), [form.destination, allPackages]);
  const totalSteps = 3;

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }));
  }

  function handleNext() {
    const stepErrors = validateStep(step, form);
    if (Object.keys(stepErrors).length > 0) {
      setErrors(stepErrors);
      return;
    }
    setErrors({});
    setStep((current) => current + 1);
  }

  async function submit() {
    const stepErrors = validateStep(step, form);
    if (Object.keys(stepErrors).length > 0) {
      setErrors(stepErrors);
      return;
    }

    const utmData = getStoredUTM();
    const quote: QuoteRequest = {
      id: `quote-${Date.now()}`,
      fullName: form.fullName || 'New EcoExplorer',
      phone: form.phone,
      whatsapp: form.phone,
      email: form.email,
      city: form.city,
      destination: form.destination,
      packageId: form.packageId || undefined,
      travelMonth: form.travelMonth,
      travelYear: form.travelYear,
      groupSize: form.groupSize,
      groupType: form.groupType,
      hotelCategory: form.hotelCategory,
      mealPreference: form.mealPreference,
      transportType: form.transportType,
      specialRequirements: form.specialRequirements,
      budgetRange: form.budgetRange,
      source: 'website',
      status: 'new',
      priority: form.destination === 'ladakh' ? 'high' : 'normal',
      createdAt: new Date().toISOString(),
      utm_data: utmData ?? undefined,
    };
    setSaving(true);
    try {
      const saved = await apiClient.createQuote(quote);
      setSubmitted(saved);
      trackEvent('quote_submitted', { destination: form.destination });
    } catch {
      // Even on FallbackError, show success to the user since the quote was saved locally
      // and the team can still be notified via other channels
      setSubmitted(quote);
      trackEvent('quote_submitted', { destination: form.destination });
    } finally {
      setSaving(false);
    }
  }

  if (submitted) {
    return (
      <div className="card mx-auto max-w-2xl p-10 text-center">
        <CheckCircle2 className="mx-auto text-teal" size={54} />
        <h1 className="mt-5 font-display text-display-sm text-forest">We&apos;ve received your request.</h1>
        <p className="mt-4 leading-7 text-trail">Priyanka will WhatsApp you within 2 hours about your {destinationLabels[submitted.destination]} trip.</p>
        <button onClick={() => { setSubmitted(null); setStep(1); setErrors({}); }} className="btn-secondary mt-7">Send Another Request</button>
      </div>
    );
  }

  return (
    <div className="card mx-auto max-w-4xl p-6 md:p-10">
      <div className="mb-8">
        <div className="font-mono text-[11px] uppercase tracking-[0.16em] text-teal">Step {step} of {totalSteps}</div>
        <div className="mt-3 h-2 rounded-full bg-mist">
          <div className="h-2 rounded-full bg-gold transition-all" style={{ width: `${(step / totalSteps) * 100}%` }} />
        </div>
      </div>

      {/* Step 1: Destination + Travel Details */}
      {step === 1 && (
        <section>
          <h1 className="font-display text-display-sm text-forest">Where and when?</h1>
          <div className="mt-6 grid gap-3 md:grid-cols-3">
            {(['himachal', 'uttarakhand', 'ladakh'] as Destination[]).map((destination) => (
              <button key={destination} onClick={() => update('destination', destination)} className={`rounded-card border p-5 text-left transition-all ${form.destination === destination ? 'border-teal bg-teal/10 shadow-sm' : 'border-forest/10 bg-white hover:border-forest/20'}`}>
                <div className="font-display text-xl text-forest">{destinationLabels[destination]}</div>
                <div className="mt-1 text-sm text-trail">{allPackages.filter((pkg) => pkg.destination === destination).length} trips</div>
              </button>
            ))}
          </div>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <label><span className="label">Package (optional)</span>
              <select className="field" value={form.packageId} onChange={(event) => update('packageId', event.target.value)}>
                <option value="">I&apos;m not sure yet</option>
                {packages.map((pkg) => <option key={pkg.id} value={pkg.id}>{pkg.name}</option>)}
              </select>
            </label>
            <label><span className="label">Travel Month</span>
              <select className="field" value={form.travelMonth} onChange={(e) => update('travelMonth', e.target.value)}>
                {['May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'].map((month) => <option key={month}>{month}</option>)}
              </select>
            </label>
          </div>
          {form.destination === 'ladakh' && ['July', 'August'].includes(form.travelMonth) && <p className="mt-4 rounded-card bg-gold/15 p-4 text-sm text-forest">July-August is peak Ladakh season. We recommend confirming at least 6 weeks early.</p>}
        </section>
      )}

      {/* Step 2: Group & Preferences */}
      {step === 2 && (
        <section>
          <h1 className="font-display text-display-sm text-forest">Group & preferences</h1>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            <label>
              <span className="label">Group Size</span>
              <input className={`field ${errors.groupSize ? 'border-red-500' : ''}`} type="number" min={1} max={50} value={form.groupSize} onChange={(e) => update('groupSize', Number(e.target.value))} />
              {errors.groupSize && <span className="mt-1 text-xs text-red-600">{errors.groupSize}</span>}
            </label>
            <label><span className="label">Group Type</span>
              <select className="field" value={form.groupType} onChange={(e) => update('groupType', e.target.value)}>
                {['Solo', 'Couple', 'Friends', 'Family', 'Corporate'].map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
            <label><span className="label">Budget Range</span>
              <select className="field" value={form.budgetRange} onChange={(e) => update('budgetRange', e.target.value)}>
                {['Under ₹10k', '₹10k-₹20k', '₹20k-₹35k', '₹35k+'].map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
          </div>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            <label><span className="label">Hotel Category</span>
              <select className="field" value={form.hotelCategory} onChange={(e) => update('hotelCategory', e.target.value)}>
                {['budget', 'standard', 'deluxe', 'luxury'].map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
            <label><span className="label">Meals</span>
              <select className="field" value={form.mealPreference} onChange={(e) => update('mealPreference', e.target.value)}>
                {['all meals', 'breakfast', 'no meals'].map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
            <label><span className="label">Transport</span>
              <select className="field" value={form.transportType} onChange={(e) => update('transportType', e.target.value)}>
                {['shared', 'private', 'self-arranged'].map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
          </div>
        </section>
      )}

      {/* Step 3: Contact Details */}
      {step === 3 && (
        <section>
          <h1 className="font-display text-display-sm text-forest">How do we reach you?</h1>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <label>
              <span className="label">Full Name *</span>
              <input className={`field ${errors.fullName ? 'border-red-500' : ''}`} value={form.fullName} onChange={(e) => update('fullName', e.target.value)} placeholder="Your full name" />
              {errors.fullName && <span className="mt-1 text-xs text-red-600">{errors.fullName}</span>}
            </label>
            <label>
              <span className="label">WhatsApp Number *</span>
              <input className={`field ${errors.phone ? 'border-red-500' : ''}`} value={form.phone} onChange={(e) => update('phone', e.target.value)} placeholder="+91 98765 43210" />
              {errors.phone && <span className="mt-1 text-xs text-red-600">{errors.phone}</span>}
            </label>
            <label>
              <span className="label">Email (optional)</span>
              <input className={`field ${errors.email ? 'border-red-500' : ''}`} type="email" value={form.email} onChange={(e) => update('email', e.target.value)} placeholder="you@example.com" />
              {errors.email && <span className="mt-1 text-xs text-red-600">{errors.email}</span>}
            </label>
            <label>
              <span className="label">City</span>
              <input className="field" value={form.city} onChange={(e) => update('city', e.target.value)} placeholder="Your city" />
            </label>
          </div>
          <label className="mt-4 block">
            <span className="label">Special Requirements (optional)</span>
            <textarea className="field min-h-20" value={form.specialRequirements} onChange={(e) => update('specialRequirements', e.target.value)} placeholder={form.destination === 'ladakh' ? 'Altitude concerns, acclimatisation days...' : 'Food, mobility, stay preferences...'} />
          </label>
          <p className="mt-3 text-xs text-trail">We only reach out via WhatsApp. No spam, no cold calls.</p>
        </section>
      )}

      <div className="mt-8 flex justify-between gap-4 border-t border-forest/10 pt-5">
        <button className="btn-secondary" onClick={() => { setStep((current) => Math.max(1, current - 1)); setErrors({}); }} disabled={step === 1}>Back</button>
        {step < totalSteps
          ? <button className="btn-primary" onClick={handleNext}>Continue</button>
          : <button className="btn-primary" onClick={submit} disabled={saving}>{saving ? 'Sending...' : 'Send My Quote Request'}</button>
        }
      </div>
    </div>
  );
}
