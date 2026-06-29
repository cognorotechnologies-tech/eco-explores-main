import type { Metadata } from 'next';
import { ConsultationForm } from '@/components/ConsultationForm';
import { CalcomEmbed } from '@/components/CalcomEmbed';
import { ImageFrame } from '@/components/ImageFrame';
import { PageShell } from '@/components/PageShell';
import { BreadcrumbNav } from '@/components/seo/BreadcrumbNav';
import { settingValue, resolveImageUrl } from '@/lib/data';
import { generateCanonicalUrl } from '@/lib/seo/canonical';

export const metadata: Metadata = {
  description: 'Book a free consultation with EcoExplores. Share your travel style and get a personalised Himalayan route suggestion within 4 hours.',
  alternates: {
    canonical: generateCanonicalUrl('/consultation'),
  },
};

export default async function ConsultationPage() {
  const [expertPhotoUrl, expertName, expertTitle] = await Promise.all([
    resolveImageUrl(await settingValue('expert_photo_id')),
    settingValue('expert_name'),
    settingValue('expert_title'),
  ]);

  const calcomUrl = process.env.CALCOM_EMBED_URL || '';

  return (
    <PageShell>
      <BreadcrumbNav items={[
        { label: 'Home', href: '/' },
        { label: 'Consultation' },
      ]} />

      <section className="grid min-h-screen gap-10 bg-forest px-[8%] pb-20 pt-32 text-white lg:grid-cols-2 lg:items-center">
        <div>
          <span className="eyebrow text-gold-light">100% Free - No Commitment</span>
          <h1 className="mt-4 font-display text-display-lg">Choose the right Himalayan route before you book.</h1>
          <p className="mt-6 max-w-xl text-lg font-light leading-8 text-white/68">Share your group, season and travel style. We will respond with a practical route suggestion and the next best action.</p>
          <div className="mt-8 flex items-center gap-4 rounded-card border border-white/10 bg-white/5 p-5">
            <div className="relative h-16 w-16 overflow-hidden rounded-full">
              <ImageFrame src={expertPhotoUrl} alt={`${expertName || 'Travel expert'} - ${expertTitle || 'EcoExplores consultant'}`} sizes="64px" />
            </div>
            <div>
              <div className="font-display text-xl">{expertName}</div>
              <div className="text-sm text-white/55">{expertTitle}</div>
            </div>
          </div>
        </div>
        <div className="card p-8 text-deep">
          <h2 className="font-display text-3xl text-forest">
            {calcomUrl ? 'Book your free consultation.' : 'Tell us the shape of your trip.'}
          </h2>
          <p className="mt-2 text-sm text-trail">
            {calcomUrl
              ? 'Pick a time that works for you and we will call to discuss your ideal Himalayan adventure.'
              : 'Fill in the details below and we will get back to you with a personalised route suggestion.'}
          </p>
          <div className="mt-6">
            {calcomUrl ? <CalcomEmbed calLink={calcomUrl} /> : <ConsultationForm />}
          </div>
        </div>
      </section>
    </PageShell>
  );
}
