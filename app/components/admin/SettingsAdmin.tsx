'use client';

import { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { apiClient, FallbackError } from '@/lib/api-client';
import type { SiteSetting } from '@/lib/types';
import { MediaLibraryPicker } from './MediaLibraryPicker';
import { useToast } from './Toast';

export function SettingsAdmin() {
  const [settings, setSettings] = useState<SiteSetting[]>([]);
  const [source, setSource] = useState('Loading...');
  const [revalidationMsg, setRevalidationMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const toast = useToast();
  useEffect(() => {
    apiClient.settings().then((items) => {
      setSettings(items);
      setSource('Supabase when configured, local fallback otherwise');
    });
  }, []);

  function update(key: string, value: string) {
    setSettings((current) => current.map((setting) => setting.key === key ? { ...setting, value } : setting));
  }

  async function save() {
    try {
      const saved = await apiClient.saveSettings(settings);
      setSettings(saved);
      toast.success('Settings saved');
    } catch (err) {
      if (err instanceof FallbackError) {
        toast.error('Server save failed — settings saved locally only. They will NOT persist across deploys.');
      } else {
        toast.error(err instanceof Error ? err.message : 'Failed to save settings');
      }
      return;
    }

    // Trigger ISR revalidation for affected paths
    const paths = ['/'];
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
  }

  const grouped = settings.reduce<Record<string, SiteSetting[]>>((acc, setting) => {
    acc[setting.section] = [...(acc[setting.section] ?? []), setting];
    return acc;
  }, {});

  return (
    <div>
      <div className="flex justify-between gap-4">
        <div><span className="eyebrow">Site settings</span><h1 className="mt-2 font-display text-display-sm text-forest">Content and image controls</h1><p className="mt-2 text-sm text-trail">{source}</p></div>
        <button className="btn-primary h-fit" onClick={save}><Save size={16} /> Save</button>
      </div>
      {revalidationMsg && (
        <p className={`mt-3 text-sm ${revalidationMsg.type === 'success' ? 'text-teal' : 'text-red-600'}`}>
          {revalidationMsg.text}
        </p>
      )}
      <div className="mt-8 grid gap-6">
        {Object.entries(grouped).map(([section, items]) => (
          <section key={section} className="card p-6">
            <h2 className="font-display text-3xl capitalize text-forest">{section}</h2>
            <div className="mt-5 grid gap-5 md:grid-cols-2">
              {items.map((setting) => (
                <div key={setting.key}>
                  <span className="label">{setting.label}</span>
                  {setting.type === 'image_id' ? (
                    <MediaLibraryPicker value={setting.value} onSelect={(id) => update(setting.key, id)} />
                  ) : setting.type === 'boolean' ? (
                    <select className="field" value={setting.value} onChange={(e) => update(setting.key, e.target.value)}><option value="true">Enabled</option><option value="false">Disabled</option></select>
                  ) : (
                    <input className="field" value={setting.value} onChange={(e) => update(setting.key, e.target.value)} />
                  )}
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
