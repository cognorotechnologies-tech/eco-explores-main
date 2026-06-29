'use client';

import type { Contact, MediaItem, QuoteRequest, SiteSetting, TourPackage } from './types';

const keys = {
  media: 'ecoexplores.media',
  packages: 'ecoexplores.packages',
  quotes: 'ecoexplores.quotes',
  settings: 'ecoexplores.settings',
  contacts: 'ecoexplores.contacts'
};

function read<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  const raw = window.localStorage.getItem(key);
  if (!raw) {
    return fallback;
  }
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function write<T>(key: string, value: T): T {
  window.localStorage.setItem(key, JSON.stringify(value));
  window.dispatchEvent(new Event('ecoexplores:store'));
  return value;
}

export const localStore = {
  media: () => read<MediaItem[]>(keys.media, []),
  saveMedia: (items: MediaItem[]) => write(keys.media, items),
  packages: () => read<TourPackage[]>(keys.packages, []),
  savePackages: (items: TourPackage[]) => write(keys.packages, items),
  quotes: () => read<QuoteRequest[]>(keys.quotes, []),
  saveQuotes: (items: QuoteRequest[]) => write(keys.quotes, items),
  settings: () => read<SiteSetting[]>(keys.settings, []),
  saveSettings: (items: SiteSetting[]) => write(keys.settings, items),
  contacts: () => read<Contact[]>(keys.contacts, []),
  reset: () => {
    Object.values(keys).forEach((key) => window.localStorage.removeItem(key));
    window.dispatchEvent(new Event('ecoexplores:store'));
  }
};
