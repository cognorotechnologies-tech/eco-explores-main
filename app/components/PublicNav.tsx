'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, Leaf, Menu, X } from 'lucide-react';
import { megaMenu, slideRight } from '@/lib/animations';
import { destinationLabels } from '@/lib/data-labels';
import { ImageFrame } from './ImageFrame';
import type { Destination, TourPackage } from '@/lib/types';

export type NavDestinationData = {
  key: Destination;
  slug: string;
  imageUrl: string | null;
  packages: Pick<TourPackage, 'id' | 'name' | 'slug'>[];
};

type Props = {
  destinations: NavDestinationData[];
};

const navLinks = [
  { href: '/destinations/himachal', label: 'Himachal' },
  { href: '/destinations/uttarakhand', label: 'Uttarakhand' },
  { href: '/destinations/leh-ladakh', label: 'Leh Ladakh' },
  { href: '/blog', label: 'Guides' },
  { href: '/contact', label: 'Contact' },
];

/** Scrollable package list with gradient fade that hides when scrolled to bottom */
function ScrollablePackageList({ packages }: { packages: Pick<TourPackage, 'id' | 'name' | 'slug'>[] }) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [showFade, setShowFade] = useState(true);

  const handleScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 2;
    setShowFade(!atBottom);
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    // Check initial state (in case content doesn't overflow)
    const isScrollable = el.scrollHeight > el.clientHeight;
    setShowFade(isScrollable);
    el.addEventListener('scroll', handleScroll, { passive: true });
    return () => el.removeEventListener('scroll', handleScroll);
  }, [handleScroll, packages]);

  return (
    <div className="relative mt-3">
      <div ref={scrollRef} className="max-h-[400px] overflow-y-auto pr-2">
        <div className="grid gap-1.5">
          {packages.map((pkg) => (
            <Link
              key={pkg.id}
              href={`/tours/${pkg.slug}`}
              className="text-sm text-white/50 transition-colors duration-300 hover:text-teal-light"
            >
              {pkg.name}
            </Link>
          ))}
        </div>
      </div>
      {/* Gradient fade scroll indicator — hidden when scrolled to bottom */}
      {packages.length > 6 && showFade && (
        <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-8 bg-gradient-to-t from-deep to-transparent" />
      )}
    </div>
  );
}

export function PublicNav({ destinations }: Props) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [megaOpen, setMegaOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileDestOpen, setMobileDestOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 80);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setMegaOpen(false);
  }, [pathname]);

  const isActive = (href: string) => pathname === href || pathname.startsWith(href + '/');

  return (
    <>
      <header
        className={`fixed left-0 right-0 top-0 z-50 transition-all duration-300 ${
          scrolled
            ? 'border-b border-white/10 bg-deep/95 backdrop-blur-md'
            : 'bg-transparent'
        }`}
      >
        <div className="flex h-[72px] items-center justify-between px-[8%]">
          {/* Logo */}
          <Link href="/" className="relative z-10 flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-card bg-teal/20 text-teal-light">
              <Leaf size={22} />
            </span>
            <span className="font-display text-[22px] text-white">
              Eco <span className="text-teal-light">Explores</span>
            </span>
          </Link>

          {/* Desktop nav */}
          <nav className="hidden items-center gap-7 lg:flex">
            {navLinks.map((link) => {
              const isDest = link.href.startsWith('/destinations');
              if (isDest && link.label === 'Himachal') {
                return (
                  <div
                    key="destinations"
                    className="relative"
                    onMouseEnter={() => setMegaOpen(true)}
                    onMouseLeave={() => setMegaOpen(false)}
                  >
                    <button
                      className={`flex items-center gap-1 text-xs font-bold uppercase tracking-[0.14em] transition-colors duration-300 ${
                        pathname.startsWith('/destinations')
                          ? 'text-white'
                          : 'text-white/70 hover:text-gold-light'
                      }`}
                    >
                      Destinations <ChevronDown size={14} className={`transition-transform duration-300 ${megaOpen ? 'rotate-180' : ''}`} />
                    </button>

                    <AnimatePresence>
                      {megaOpen && (
                        <motion.div
                          variants={megaMenu}
                          initial="hidden"
                          animate="visible"
                          exit="exit"
                          className="absolute left-1/2 top-full w-[680px] -translate-x-1/2 pt-3"
                        >
                          <div className="grid grid-cols-3 gap-6 rounded-modal border border-white/10 bg-deep p-6 shadow-modal">
                            {destinations.map((dest) => (
                              <div key={dest.key} className="flex flex-col">
                                <Link
                                  href={`/destinations/${dest.slug}`}
                                  className="group flex items-center gap-3"
                                >
                                  <div className="relative h-[52px] w-[52px] shrink-0 overflow-hidden rounded-full">
                                    <ImageFrame src={dest.imageUrl} />
                                  </div>
                                  <div>
                                    <div className="font-display text-base text-white group-hover:text-gold-light transition-colors duration-300">
                                      {destinationLabels[dest.key]}
                                    </div>
                                    <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-white/40">
                                      {dest.packages.length} packages
                                    </div>
                                  </div>
                                </Link>
                                {/* Scrollable package list with fade indicator */}
                                <ScrollablePackageList packages={dest.packages} />
                              </div>
                            ))}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              }
              if (isDest) return null;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`text-xs font-bold uppercase tracking-[0.14em] transition-colors duration-300 ${
                    isActive(link.href) ? 'text-white' : 'text-white/70 hover:text-gold-light'
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          {/* Right side */}
          <div className="flex items-center gap-3">
            <Link
              href="/consultation"
              className="hidden rounded-btn border-2 border-gold bg-gold px-5 py-2.5 text-[10px] font-extrabold uppercase tracking-[0.12em] text-deep transition-all duration-300 hover:-translate-y-0.5 hover:bg-gold-light sm:inline-flex"
            >
              Free Consultation
            </Link>
            <button
              className="grid h-11 w-11 place-items-center text-white lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={24} />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile overlay menu */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[60] bg-black/60"
              onClick={() => setMobileOpen(false)}
            />
            <motion.aside
              variants={slideRight}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="fixed right-0 top-0 z-[70] flex h-full w-80 flex-col bg-deep"
            >
              <div className="flex h-[72px] items-center justify-between px-6">
                <span className="font-display text-xl text-white">
                  Eco <span className="text-teal-light">Explores</span>
                </span>
                <button onClick={() => setMobileOpen(false)} className="text-white" aria-label="Close menu">
                  <X size={24} />
                </button>
              </div>
              <nav className="flex-1 overflow-y-auto px-6 py-4">
                <button
                  onClick={() => setMobileDestOpen(!mobileDestOpen)}
                  className="flex w-full items-center justify-between py-4 text-sm font-bold uppercase tracking-[0.14em] text-white/80"
                >
                  Destinations
                  <ChevronDown size={16} className={`transition-transform duration-300 ${mobileDestOpen ? 'rotate-180' : ''}`} />
                </button>
                <AnimatePresence>
                  {mobileDestOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden"
                    >
                      {destinations.map((dest) => (
                        <div key={dest.key}>
                          <Link
                            href={`/destinations/${dest.slug}`}
                            className="block py-3 pl-4 text-sm font-bold text-white/70 hover:text-teal-light transition-colors duration-300"
                          >
                            {destinationLabels[dest.key]}
                          </Link>
                          {/* Scrollable mobile package list */}
                          <div className="max-h-[300px] overflow-y-auto pl-8">
                            {dest.packages.map((pkg) => (
                              <Link
                                key={pkg.id}
                                href={`/tours/${pkg.slug}`}
                                className="block py-2 text-xs text-white/50 hover:text-teal-light transition-colors duration-300"
                              >
                                {pkg.name}
                              </Link>
                            ))}
                          </div>
                        </div>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
                {navLinks
                  .filter((l) => !l.href.startsWith('/destinations'))
                  .map((link) => (
                    <Link
                      key={link.href}
                      href={link.href}
                      className="block py-4 text-sm font-bold uppercase tracking-[0.14em] text-white/80 hover:text-teal-light transition-colors duration-300"
                    >
                      {link.label}
                    </Link>
                  ))}
              </nav>
              <div className="border-t border-white/10 p-6">
                <Link href="/consultation" className="btn-primary w-full text-center">
                  Free Consultation
                </Link>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
