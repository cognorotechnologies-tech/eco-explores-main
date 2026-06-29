import Link from 'next/link';
import { Instagram, Leaf, Mail, MapPin, Phone, Youtube } from 'lucide-react';

type Props = {
  settings: Record<string, string>;
};

export function Footer({ settings }: Props) {
  const sv = (key: string, fallback = '') => settings[key] ?? fallback;

  return (
    <footer className="bg-[#0D1A14] px-[8%] pb-8 pt-16 text-white">
      <div className="grid gap-10 md:grid-cols-[2fr_1fr_1fr_1fr]">
        {/* Brand column */}
        <div>
          <div className="flex items-center gap-3">
            <span className="grid h-9 w-9 place-items-center rounded-card bg-teal/20 text-teal-light">
              <Leaf size={18} />
            </span>
            <span className="font-display text-2xl">
              Eco <span className="text-teal-light">Explores</span>
            </span>
          </div>
          <p className="mt-5 max-w-sm font-display text-[15px] italic leading-7 text-white/45">
            {sv('footer_tagline')}
          </p>
          <div className="mt-5 grid gap-3 text-[13px] text-white/50">
            <a href={`tel:${sv('contact_phone')}`} className="flex items-center gap-2 hover:text-teal-light">
              <Phone size={15} /> {sv('contact_phone')}
            </a>
            <a href={`mailto:${sv('contact_email')}`} className="flex items-center gap-2 hover:text-teal-light">
              <Mail size={15} /> {sv('contact_email')}
            </a>
            <span className="flex items-center gap-2">
              <MapPin size={15} /> {sv('contact_address')}
            </span>
          </div>
          <div className="mt-4 flex gap-4">
            <a href={sv('social_instagram', 'https://instagram.com/ecoexplores')} target="_blank" rel="noopener noreferrer" className="text-white/40 transition-colors hover:text-white" aria-label="Instagram">
              <Instagram size={20} />
            </a>
            <a href={sv('social_youtube', 'https://youtube.com/@ecoexplores')} target="_blank" rel="noopener noreferrer" className="text-white/40 transition-colors hover:text-white" aria-label="YouTube">
              <Youtube size={20} />
            </a>
          </div>
          <div className="mt-4 font-mono text-[10px] uppercase tracking-[0.14em] text-teal">
            🌿 Responsible Tourism Certified
          </div>
        </div>

        {/* Destinations column */}
        <div>
          <h3 className="mb-4 font-mono text-[10px] uppercase tracking-[0.16em] text-gold-light">
            Destinations
          </h3>
          <div className="grid gap-3 text-[13px] text-white/45">
            <Link href="/destinations/himachal" className="hover:text-teal-light">Himachal Pradesh</Link>
            <Link href="/destinations/uttarakhand" className="hover:text-teal-light">Uttarakhand</Link>
            <Link href="/destinations/leh-ladakh" className="hover:text-teal-light">Leh Ladakh</Link>
          </div>
        </div>

        {/* Company column */}
        <div>
          <h3 className="mb-4 font-mono text-[10px] uppercase tracking-[0.16em] text-gold-light">
            Company
          </h3>
          <div className="grid gap-3 text-[13px] text-white/45">
            <Link href="/about" className="hover:text-teal-light">About</Link>
            <Link href="/quote" className="hover:text-teal-light">Smart Quote</Link>
            <Link href="/consultation" className="hover:text-teal-light">Free Consultation</Link>
            <Link href="/privacy" className="hover:text-teal-light">Privacy</Link>
            <Link href="/admin" className="hover:text-teal-light">Admin</Link>
          </div>
        </div>

        {/* Resources column */}
        <div>
          <h3 className="mb-4 font-mono text-[10px] uppercase tracking-[0.16em] text-gold-light">
            Resources
          </h3>
          <div className="grid gap-3 text-[13px] text-white/45">
            <Link href="/blog" className="hover:text-teal-light">Travel Guides</Link>
            <Link href="/contact" className="hover:text-teal-light">Contact Us</Link>
            <Link href="/sitemap.xml" className="hover:text-teal-light">Sitemap</Link>
          </div>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/7 pt-6 text-[11px] text-white/35 md:flex-row">
        <span>© {new Date().getFullYear()} EcoExplores. All rights reserved.</span>
        <span className="font-mono text-[10px] uppercase tracking-[0.1em]">
          Leave only footprints. Take only memories.
        </span>
      </div>
    </footer>
  );
}
