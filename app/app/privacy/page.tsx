import { PageShell } from '@/components/PageShell';

export default function PrivacyPage() {
  return (
    <PageShell>
      <section className="section-pad min-h-screen bg-cream pt-32">
        <span className="eyebrow">Privacy</span>
        <h1 className="mt-4 font-display text-display-lg text-forest">Privacy Policy</h1>
        <p className="mt-6 max-w-3xl leading-8 text-trail">EcoExplores uses quote and consultation details only to respond to travel enquiries, plan itineraries and manage customer communication. Payment processing is not part of this MVP. Integration credentials are configured through environment variables and are not exposed to public pages.</p>
      </section>
    </PageShell>
  );
}
