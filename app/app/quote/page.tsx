import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageShell } from '@/components/PageShell';
import { QuoteWizard } from '@/components/QuoteWizard';
import { BreadcrumbNav } from '@/components/seo/BreadcrumbNav';
import { activePackages } from '@/lib/data';
import { generateCanonicalUrl } from '@/lib/seo/canonical';

export const metadata: Metadata = {
  description: 'Get a personalised Himalayan tour quote in under 4 minutes. Choose your destination, group size and travel month for an instant estimate.',
  alternates: {
    canonical: generateCanonicalUrl('/quote'),
  },
};

async function QuoteContent({ searchParams }: { searchParams: Promise<{ package?: string }> }) {
  const { package: presetPackageSlug } = await searchParams;
  const packages = await activePackages();
  const packageList = packages.map((p) => ({ id: p.id, name: p.name, slug: p.slug, destination: p.destination }));
  return <QuoteWizard presetPackageSlug={presetPackageSlug} allPackages={packageList} />;
}

export default function QuotePage({ searchParams }: { searchParams: Promise<{ package?: string }> }) {
  return (
    <PageShell>
      <BreadcrumbNav items={[
        { label: 'Home', href: '/' },
        { label: 'Get Quote' },
      ]} />

      <section className="min-h-screen bg-cream px-[8%] pb-20 pt-32">
        <Suspense>
          <QuoteContent searchParams={searchParams} />
        </Suspense>
      </section>
    </PageShell>
  );
}
