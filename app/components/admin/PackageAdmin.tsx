'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Plus, Save, Trash2 } from 'lucide-react';
import { destinationLabels } from '@/lib/data-labels';
import { apiClient, FallbackError } from '@/lib/api-client';
import type { Destination, TourPackage } from '@/lib/types';
import { MediaLibraryPicker } from './MediaLibraryPicker';
import { useToast } from './Toast';
import { useConfirm } from './ConfirmDialog';

const blankPackage: TourPackage = {
  id: '',
  name: '',
  slug: '',
  destination: 'himachal',
  category: 'tour',
  durationDays: 5,
  priceFrom: 15000,
  pricePer: 'person',
  tagline: '',
  description: '',
  itinerary: [{ day: 1, title: 'Arrival', description: 'Arrival, check-in and briefing.' }],
  inclusions: ['Hotels', 'Transfers'],
  exclusions: ['Flights'],
  highlights: ['Curated route'],
  heroImageId: '',
  imageIds: [],
  difficulty: 'Easy',
  bestSeason: 'March to June',
  groupSizeMin: 1,
  groupSizeMax: 12,
  isActive: true,
  isFeatured: false,
  isSeasonalPromo: false,
  sortOrder: 99
};

function slugify(value: string) {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

export function PackageAdmin() {
  const [packages, setPackages] = useState<TourPackage[]>([]);
  const [editing, setEditing] = useState<TourPackage | null>(null);
  const [source, setSource] = useState('Loading...');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [revalidationMsg, setRevalidationMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const toast = useToast();
  const { confirm } = useConfirm();
  const originalRef = useRef<TourPackage | null>(null);

  useEffect(() => {
    apiClient.packages().then((items) => {
      setPackages(items);
      const first = items[0] ?? { ...blankPackage, id: `pkg-${Date.now()}` };
      setEditing(first);
      originalRef.current = first;
      setSource('Supabase when configured, local fallback otherwise');
    });
  }, []);

  // Unsaved changes warning on browser navigation/close
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (dirty) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty]);

  function update<K extends keyof TourPackage>(key: K, value: TourPackage[K]) {
    setEditing((current) => current ? { ...current, [key]: value } : current);
    setDirty(true);
  }

  const switchPackage = useCallback(async (pkg: TourPackage) => {
    if (dirty) {
      const ok = await confirm({
        title: 'Unsaved Changes',
        message: 'You have unsaved changes. Discard them and switch to another package?',
        confirmText: 'Discard',
        destructive: true,
      });
      if (!ok) return;
    }
    setEditing(pkg);
    originalRef.current = pkg;
    setDirty(false);
  }, [dirty, confirm]);

  const createNew = useCallback(async () => {
    if (dirty) {
      const ok = await confirm({
        title: 'Unsaved Changes',
        message: 'You have unsaved changes. Discard them and create a new package?',
        confirmText: 'Discard',
        destructive: true,
      });
      if (!ok) return;
    }
    const newPkg = { ...blankPackage, id: `pkg-${Date.now()}` };
    setEditing(newPkg);
    originalRef.current = newPkg;
    setDirty(false);
  }, [dirty, confirm]);

  async function save() {
    if (!editing || saving) return;
    setSaving(true);
    try {
      const item = { ...editing, slug: editing.slug || slugify(editing.name), id: editing.id || `pkg-${Date.now()}` };
      const saved = await apiClient.savePackage(item);
      const exists = packages.some((pkg) => pkg.id === saved.id || pkg.id === item.id);
      const next = exists ? packages.map((pkg) => (pkg.id === item.id || pkg.id === saved.id) ? saved : pkg) : [saved, ...packages];
      setPackages(next);
      setEditing(saved);
      originalRef.current = saved;
      setDirty(false);
      toast.success('Package saved successfully');

      // Trigger ISR revalidation for affected paths
      const paths = ['/', `/tours/${saved.slug}`, `/destinations/${saved.destination}`];
      try {
        const { revalidated, errors } = await apiClient.revalidate(paths);
        if (errors.length > 0) {
          setRevalidationMsg({ type: 'error', text: 'Content saved but public pages may be stale' });
        } else {
          setRevalidationMsg({ type: 'success', text: `Pages refreshed: ${revalidated.join(', ')}` });
        }
      } catch {
        setRevalidationMsg({ type: 'error', text: 'Content saved but public pages may be stale' });
      }
      setTimeout(() => setRevalidationMsg(null), 5000);
    } catch (err) {
      if (err instanceof FallbackError) {
        toast.error(`Server save failed: ${err.message}. Data saved locally only — it will NOT persist across deploys.`);
      } else {
        toast.error('Failed to save package. Please try again.');
      }
    } finally {
      setSaving(false);
    }
  }

  async function deletePackage() {
    if (!editing || deleting) return;
    const warnings: string[] = [];
    if (editing.isFeatured) warnings.push('This package is marked as FEATURED and appears on the homepage.');
    if (editing.isActive) warnings.push('This package is currently ACTIVE and visible to customers.');

    const ok = await confirm({
      title: 'Delete Package',
      message: `Are you sure you want to delete "${editing.name}"?${warnings.length > 0 ? '\n\n⚠️ ' + warnings.join('\n⚠️ ') : ''}\n\nThis action cannot be undone.`,
      confirmText: 'Delete Permanently',
      destructive: true,
    });
    if (!ok) return;

    setDeleting(true);
    try {
      await apiClient.deletePackage(editing.id);
      const next = packages.filter((pkg) => pkg.id !== editing.id);
      setPackages(next);
      const first = next[0] ?? { ...blankPackage, id: `pkg-${Date.now()}` };
      setEditing(first);
      originalRef.current = first;
      setDirty(false);
      toast.success('Package deleted');

      // Revalidate affected pages
      try {
        await apiClient.revalidate(['/', `/tours/${editing.slug}`, `/destinations/${editing.destination}`]);
      } catch { /* best effort */ }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete package');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div>
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <span className="eyebrow">Package management</span>
          <h1 className="mt-2 font-display text-display-sm text-forest">Tours and treks</h1>
          <p className="mt-2 text-sm text-trail">{source}</p>
        </div>
        <button className="btn-primary" onClick={createNew}><Plus size={16} /> New Package</button>
      </div>
      <div className="mt-8 grid gap-6 xl:grid-cols-[360px_1fr]">
        <aside className="card h-fit overflow-hidden">
          {packages.map((pkg) => (
            <button key={pkg.id} onClick={() => switchPackage(pkg)} className={`block w-full border-b border-forest/10 p-4 text-left ${editing?.id === pkg.id ? 'bg-teal/10' : 'bg-white'}`}>
              <div className="font-bold text-forest">{pkg.name}</div>
              <div className="text-xs text-trail">{destinationLabels[pkg.destination]} - ₹{pkg.priceFrom.toLocaleString('en-IN')}</div>
            </button>
          ))}
        </aside>
        {editing && (
          <section className="card p-6">
            {dirty && (
              <div className="mb-4 rounded-card border border-gold/30 bg-gold/5 px-4 py-2 text-sm text-gold">
                ⚠️ You have unsaved changes
              </div>
            )}
            <div className="grid gap-4 md:grid-cols-2">
              <label><span className="label">Name</span><input className="field" value={editing.name} onChange={(e) => update('name', e.target.value)} /></label>
              <label><span className="label">Slug</span><input className="field" value={editing.slug} onChange={(e) => update('slug', e.target.value)} placeholder={slugify(editing.name)} /></label>
              <label><span className="label">Destination</span><select className="field" value={editing.destination} onChange={(e) => update('destination', e.target.value as Destination)}>{(['himachal', 'uttarakhand', 'ladakh'] as Destination[]).map((destination) => <option key={destination} value={destination}>{destinationLabels[destination]}</option>)}</select></label>
              <label><span className="label">Category</span><select className="field" value={editing.category} onChange={(e) => update('category', e.target.value as TourPackage['category'])}>{['tour', 'trek', 'spiritual', 'honeymoon'].map((item) => <option key={item}>{item}</option>)}</select></label>
              <label><span className="label">Duration Days</span><input className="field" type="number" value={editing.durationDays} onChange={(e) => update('durationDays', Number(e.target.value))} /></label>
              <label><span className="label">Price From</span><input className="field" type="number" value={editing.priceFrom} onChange={(e) => update('priceFrom', Number(e.target.value))} /></label>
            </div>
            <label className="mt-4 block"><span className="label">Tagline</span><input className="field" value={editing.tagline} onChange={(e) => update('tagline', e.target.value)} /></label>
            <label className="mt-4 block"><span className="label">Description</span><textarea className="field min-h-28" value={editing.description} onChange={(e) => update('description', e.target.value)} /></label>
            <div className="mt-5 grid gap-5 lg:grid-cols-2">
              <div>
                <span className="label">Hero Image</span>
                <MediaLibraryPicker value={editing.heroImageId} onSelect={(id) => update('heroImageId', id)} />
              </div>
              <div>
                <span className="label">Gallery Images</span>
                <MediaLibraryPicker
                  multiple
                  selectedIds={editing.imageIds}
                  onToggle={(id) => {
                    const exists = editing.imageIds.includes(id);
                    if (exists) {
                      update('imageIds', editing.imageIds.filter((item) => item !== id));
                    } else {
                      update('imageIds', [...editing.imageIds, id]);
                    }
                  }}
                />
                {editing.imageIds.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {editing.imageIds.map((id) => (
                      <button key={id} onClick={() => update('imageIds', editing.imageIds.filter((item) => item !== id))} className="rounded-btn bg-mist px-3 py-1 text-xs hover:bg-red-50 hover:text-red-600 transition-colors">
                        {id.slice(0, 12)}… ✕
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Difficulty, Best Season, Group Size */}
            <div className="mt-5 grid gap-4 md:grid-cols-4">
              <label><span className="label">Difficulty</span><select className="field" value={editing.difficulty} onChange={(e) => update('difficulty', e.target.value)}><option>Easy</option><option>Moderate</option><option>Challenging</option></select></label>
              <label><span className="label">Best Season</span><input className="field" value={editing.bestSeason} onChange={(e) => update('bestSeason', e.target.value)} placeholder="e.g. March to June" /></label>
              <label><span className="label">Min Group</span><input className="field" type="number" value={editing.groupSizeMin} onChange={(e) => update('groupSizeMin', Number(e.target.value))} /></label>
              <label><span className="label">Max Group</span><input className="field" type="number" value={editing.groupSizeMax} onChange={(e) => update('groupSizeMax', Number(e.target.value))} /></label>
            </div>

            {/* Itinerary Builder */}
            <div className="mt-6 border-t border-forest/10 pt-6">
              <div className="flex items-center justify-between">
                <span className="label">Day-by-Day Itinerary ({editing.itinerary.length} days)</span>
                <button
                  type="button"
                  className="btn-secondary px-3 py-1.5 text-[10px]"
                  onClick={() => update('itinerary', [...editing.itinerary, { day: editing.itinerary.length + 1, title: '', description: '' }])}
                >
                  <Plus size={12} /> Add Day
                </button>
              </div>
              <div className="mt-3 max-h-[400px] space-y-3 overflow-y-auto pr-2">
                {editing.itinerary.map((day, idx) => (
                  <div key={idx} className="rounded-card border border-forest/10 bg-cream/50 p-3">
                    <div className="flex items-center gap-2">
                      <span className="shrink-0 rounded-full bg-teal px-2 py-0.5 text-[10px] font-bold text-white">Day {day.day}</span>
                      <input
                        className="field flex-1 py-1.5 text-sm"
                        value={day.title}
                        onChange={(e) => {
                          const next = [...editing.itinerary];
                          next[idx] = { ...next[idx], title: e.target.value };
                          update('itinerary', next);
                        }}
                        placeholder="Day title (e.g. Arrival in Leh)"
                      />
                      <button
                        type="button"
                        className="shrink-0 text-xs text-trail hover:text-terra"
                        onClick={() => update('itinerary', editing.itinerary.filter((_, i) => i !== idx))}
                      >
                        ✕
                      </button>
                    </div>
                    <textarea
                      className="field mt-2 min-h-16 text-sm"
                      value={day.description}
                      onChange={(e) => {
                        const next = [...editing.itinerary];
                        next[idx] = { ...next[idx], description: e.target.value };
                        update('itinerary', next);
                      }}
                      placeholder="Day description and activities..."
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Inclusions */}
            <div className="mt-6 border-t border-forest/10 pt-6">
              <div className="flex items-center justify-between">
                <span className="label">Inclusions ({editing.inclusions.length})</span>
                <button
                  type="button"
                  className="btn-secondary px-3 py-1.5 text-[10px]"
                  onClick={() => update('inclusions', [...editing.inclusions, ''])}
                >
                  <Plus size={12} /> Add
                </button>
              </div>
              <div className="mt-2 space-y-2">
                {editing.inclusions.map((item, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <span className="text-teal">✓</span>
                    <input
                      className="field flex-1 py-1.5 text-sm"
                      value={item}
                      onChange={(e) => {
                        const next = [...editing.inclusions];
                        next[idx] = e.target.value;
                        update('inclusions', next);
                      }}
                      placeholder="e.g. Accommodation on twin sharing"
                    />
                    <button type="button" className="text-xs text-trail hover:text-terra" onClick={() => update('inclusions', editing.inclusions.filter((_, i) => i !== idx))}>✕</button>
                  </div>
                ))}
              </div>
            </div>

            {/* Exclusions */}
            <div className="mt-5">
              <div className="flex items-center justify-between">
                <span className="label">Exclusions ({editing.exclusions.length})</span>
                <button
                  type="button"
                  className="btn-secondary px-3 py-1.5 text-[10px]"
                  onClick={() => update('exclusions', [...editing.exclusions, ''])}
                >
                  <Plus size={12} /> Add
                </button>
              </div>
              <div className="mt-2 space-y-2">
                {editing.exclusions.map((item, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <span className="text-terra">✗</span>
                    <input
                      className="field flex-1 py-1.5 text-sm"
                      value={item}
                      onChange={(e) => {
                        const next = [...editing.exclusions];
                        next[idx] = e.target.value;
                        update('exclusions', next);
                      }}
                      placeholder="e.g. Airfare to/from destination"
                    />
                    <button type="button" className="text-xs text-trail hover:text-terra" onClick={() => update('exclusions', editing.exclusions.filter((_, i) => i !== idx))}>✕</button>
                  </div>
                ))}
              </div>
            </div>

            {/* Highlights */}
            <div className="mt-5">
              <div className="flex items-center justify-between">
                <span className="label">Highlights ({editing.highlights.length})</span>
                <button
                  type="button"
                  className="btn-secondary px-3 py-1.5 text-[10px]"
                  onClick={() => update('highlights', [...editing.highlights, ''])}
                >
                  <Plus size={12} /> Add
                </button>
              </div>
              <div className="mt-2 space-y-2">
                {editing.highlights.map((item, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <span className="text-gold">★</span>
                    <input
                      className="field flex-1 py-1.5 text-sm"
                      value={item}
                      onChange={(e) => {
                        const next = [...editing.highlights];
                        next[idx] = e.target.value;
                        update('highlights', next);
                      }}
                      placeholder="e.g. Traverse Khardung La Pass at 18,380 ft"
                    />
                    <button type="button" className="text-xs text-trail hover:text-terra" onClick={() => update('highlights', editing.highlights.filter((_, i) => i !== idx))}>✕</button>
                  </div>
                ))}
              </div>
            </div>
            <div className="mt-5 flex flex-wrap gap-5">
              <label className="flex items-center gap-2"><input type="checkbox" checked={editing.isActive} onChange={(e) => update('isActive', e.target.checked)} /> Active</label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={editing.isFeatured} onChange={(e) => update('isFeatured', e.target.checked)} /> Featured</label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={editing.isSeasonalPromo} onChange={(e) => update('isSeasonalPromo', e.target.checked)} /> Seasonal Promo</label>
            </div>
            <div className="mt-6 flex items-center gap-3">
              <button className="btn-primary" onClick={save} disabled={saving}>
                <Save size={16} /> {saving ? 'Saving...' : 'Save Package'}
              </button>
              {packages.some((pkg) => pkg.id === editing.id) && (
                <button
                  className="inline-flex items-center gap-1.5 rounded-btn bg-red-50 px-4 py-2.5 text-sm font-medium text-red-600 transition-colors hover:bg-red-100 disabled:opacity-50"
                  onClick={deletePackage}
                  disabled={deleting}
                >
                  <Trash2 size={16} /> {deleting ? 'Deleting...' : 'Delete'}
                </button>
              )}
            </div>
            {revalidationMsg && (
              <p className={`mt-3 text-sm ${revalidationMsg.type === 'success' ? 'text-teal' : 'text-red-600'}`}>
                {revalidationMsg.text}
              </p>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
