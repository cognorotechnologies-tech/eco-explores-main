'use client';

import { localStore } from './local-store';
import type { Contact, MediaItem, QuoteRequest, SiteSetting, TourPackage } from './types';

/** Indicates data was served from localStorage fallback (not persisted to server) */
export class FallbackError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'FallbackError';
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {})
    }
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error ?? `Request failed: ${response.status}`);
  }

  return response.json() as Promise<T>;
}

export const apiClient = {
  async quotes() {
    try {
      const { data } = await request<{ data: QuoteRequest[] }>('/api/quotes');
      return data;
    } catch {
      return localStore.quotes();
    }
  },
  async createQuote(quote: QuoteRequest) {
    try {
      const { data } = await request<{ data: QuoteRequest }>('/api/quotes', {
        method: 'POST',
        body: JSON.stringify(quote)
      });
      return data;
    } catch (err) {
      // Still save locally so user doesn't lose their submission, but propagate error
      localStore.saveQuotes([quote, ...localStore.quotes()]);
      throw new FallbackError(
        err instanceof Error ? err.message : 'Failed to save quote to server. Saved locally as backup.'
      );
    }
  },
  async updateQuote(id: string, patch: Partial<QuoteRequest>) {
    try {
      const { data } = await request<{ data: QuoteRequest }>(`/api/quotes/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(patch)
      });
      return data;
    } catch (err) {
      const next = localStore.quotes().map((quote) => (quote.id === id ? { ...quote, ...patch } : quote));
      localStore.saveQuotes(next);
      throw new FallbackError(
        err instanceof Error ? err.message : 'Failed to update quote on server. Changes saved locally.'
      );
    }
  },
  async media() {
    try {
      const { data } = await request<{ data: MediaItem[] }>('/api/media');
      return data;
    } catch {
      return localStore.media();
    }
  },
  async saveMedia(item: MediaItem) {
    try {
      const { data } = await request<{ data: MediaItem }>('/api/media', {
        method: 'POST',
        body: JSON.stringify(item)
      });
      return data;
    } catch (err) {
      localStore.saveMedia([item, ...localStore.media()]);
      throw new FallbackError(
        err instanceof Error ? err.message : 'Failed to save media to server. Saved locally as backup.'
      );
    }
  },
  async updateMedia(id: string, patch: Partial<MediaItem>) {
    try {
      const { data } = await request<{ data: MediaItem }>(`/api/media/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(patch)
      });
      return data;
    } catch (err) {
      const next = localStore.media().map((item) => (item.id === id ? { ...item, ...patch } : item));
      localStore.saveMedia(next);
      throw new FallbackError(
        err instanceof Error ? err.message : 'Failed to update media on server. Changes saved locally.'
      );
    }
  },
  async deleteMedia(id: string) {
    await request<{ ok: boolean }>(`/api/media/${id}`, { method: 'DELETE' });
  },
  async packages() {
    try {
      const { data } = await request<{ data: TourPackage[] }>('/api/packages');
      return data;
    } catch {
      return localStore.packages();
    }
  },
  async savePackage(pkg: TourPackage) {
    try {
      const { data } = await request<{ data: TourPackage }>('/api/packages', {
        method: 'POST',
        body: JSON.stringify(pkg)
      });
      return data;
    } catch (err) {
      const items = localStore.packages();
      const exists = items.some((item) => item.id === pkg.id);
      const next = exists ? items.map((item) => (item.id === pkg.id ? pkg : item)) : [pkg, ...items];
      localStore.savePackages(next);
      throw new FallbackError(
        err instanceof Error ? err.message : 'Failed to save package to server. Saved locally as backup.'
      );
    }
  },
  async deletePackage(id: string) {
    await request<{ ok: boolean }>(`/api/packages/${id}`, { method: 'DELETE' });
  },
  async settings() {
    try {
      const { data } = await request<{ data: SiteSetting[] }>('/api/settings');
      return data;
    } catch {
      return localStore.settings();
    }
  },
  async saveSettings(settings: SiteSetting[]) {
    try {
      const { data } = await request<{ data: SiteSetting[] }>('/api/settings', {
        method: 'PUT',
        body: JSON.stringify(settings)
      });
      return data;
    } catch (err) {
      localStore.saveSettings(settings);
      throw new FallbackError(
        err instanceof Error ? err.message : 'Failed to save settings to server. Changes saved locally.'
      );
    }
  },
  async contacts() {
    try {
      const { data } = await request<{ data: Contact[] }>('/api/contacts');
      return data;
    } catch {
      return localStore.contacts();
    }
  },
  async revalidate(paths: string[]) {
    const { revalidated, errors } = await request<{ revalidated: string[]; errors: string[] }>('/api/admin/revalidate', {
      method: 'POST',
      body: JSON.stringify({ paths })
    });
    return { revalidated, errors };
  }
};
