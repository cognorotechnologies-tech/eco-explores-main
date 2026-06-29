'use client';

import { useState } from 'react';
import Image from 'next/image';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { MediaItem } from '@/lib/types';

export function GallerySection({ items }: { items: MediaItem[] }) {
  const [open, setOpen] = useState<number | null>(null);

  return (
    <>
      <div className="mt-8 columns-2 gap-2 md:columns-3 xl:columns-4">
        {items.map((item, i) => {
          const url = item.url;
          return (
            <button
              key={item.id}
              onClick={() => setOpen(i)}
              className="group relative mb-2 block w-full break-inside-avoid overflow-hidden rounded-card bg-mist"
              style={{ aspectRatio: i % 3 === 0 ? '3/4' : i % 3 === 1 ? '4/3' : '1/1' }}
            >
              {url && (
                <Image src={url} alt={item.altText} fill className="object-cover transition-transform duration-500 group-hover:scale-105" sizes="(max-width:768px) 50vw, 25vw" loading="lazy" />
              )}
              <div className="absolute inset-0 bg-deep/0 transition-colors duration-300 group-hover:bg-deep/50" />
              <span className="absolute bottom-3 left-3 translate-y-2 font-mono text-[10px] uppercase tracking-[0.14em] text-gold-light opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
                {item.destination}
              </span>
            </button>
          );
        })}
      </div>

      <AnimatePresence>
        {open !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="lightbox-overlay"
            onClick={() => setOpen(null)}
          >
            <button className="absolute right-6 top-6 z-10 text-white/70 hover:text-white" onClick={() => setOpen(null)} aria-label="Close">
              <X size={28} />
            </button>
            <button
              className="absolute left-4 top-1/2 z-10 -translate-y-1/2 text-white/50 hover:text-white"
              onClick={(e) => { e.stopPropagation(); setOpen(Math.max(0, open - 1)); }}
              aria-label="Previous"
            >
              <ChevronLeft size={36} />
            </button>
            <button
              className="absolute right-4 top-1/2 z-10 -translate-y-1/2 text-white/50 hover:text-white"
              onClick={(e) => { e.stopPropagation(); setOpen(Math.min(items.length - 1, open + 1)); }}
              aria-label="Next"
            >
              <ChevronRight size={36} />
            </button>
            <motion.div
              key={open}
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative max-h-[85vh] max-w-[90vw]"
              onClick={(e) => e.stopPropagation()}
            >
              {items[open].url && (
                <Image
                  src={items[open].url}
                  alt={items[open].altText}
                  width={1200}
                  height={800}
                  className="max-h-[85vh] w-auto rounded-modal object-contain"
                />
              )}
              {items[open].caption && (
                <p className="mt-3 text-center text-sm text-white/60">{items[open].caption}</p>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
