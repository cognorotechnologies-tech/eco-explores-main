import { getSettingsBatch, packagesByDestination, resolveImageUrl } from '@/lib/data';
import type { NavDestinationData } from './PublicNav';
import { PublicNav } from './PublicNav';
import { Footer } from './Footer';
import { WhatsAppFloat } from './WhatsAppFloat';

export async function PageShell({ children }: { children: React.ReactNode }) {
  // Single batch for all navigation + footer settings
  const settingsKeys = [
    'himachal_hero_image_id', 'uttarakhand_hero_image_id', 'ladakh_hero_image_id',
    'footer_tagline', 'contact_phone', 'contact_email', 'contact_address',
    'contact_whatsapp', 'social_instagram', 'social_youtube',
  ];

  // Parallelize settings batch and package queries
  const [settings, himachalPkgs, uttarakhandPkgs, ladakhPkgs] = await Promise.all([
    getSettingsBatch(settingsKeys),
    packagesByDestination('himachal'),
    packagesByDestination('uttarakhand'),
    packagesByDestination('ladakh'),
  ]);

  // Resolve images in parallel using batch results
  const [himachalImg, uttarakhandImg, ladakhImg] = await Promise.all([
    resolveImageUrl(settings['himachal_hero_image_id']),
    resolveImageUrl(settings['uttarakhand_hero_image_id']),
    resolveImageUrl(settings['ladakh_hero_image_id']),
  ]);

  const navDestinations: NavDestinationData[] = [
    { key: 'himachal', slug: 'himachal', imageUrl: himachalImg, packages: himachalPkgs.map((p) => ({ id: p.id, name: p.name, slug: p.slug })) },
    { key: 'uttarakhand', slug: 'uttarakhand', imageUrl: uttarakhandImg, packages: uttarakhandPkgs.map((p) => ({ id: p.id, name: p.name, slug: p.slug })) },
    { key: 'ladakh', slug: 'leh-ladakh', imageUrl: ladakhImg, packages: ladakhPkgs.map((p) => ({ id: p.id, name: p.name, slug: p.slug })) },
  ];

  // Footer settings from the same batch
  const footerSettings: Record<string, string> = {
    footer_tagline: settings['footer_tagline'] ?? '',
    contact_phone: settings['contact_phone'] ?? '',
    contact_email: settings['contact_email'] ?? '',
    contact_address: settings['contact_address'] ?? '',
    contact_whatsapp: settings['contact_whatsapp'] ?? '',
    social_instagram: settings['social_instagram'] ?? '',
    social_youtube: settings['social_youtube'] ?? '',
  };

  const whatsappPhone = settings['contact_whatsapp'] || '919317623773';

  return (
    <>
      <PublicNav destinations={navDestinations} />
      <main>{children}</main>
      <Footer settings={footerSettings} />
      <WhatsAppFloat phone={whatsappPhone} />
    </>
  );
}
