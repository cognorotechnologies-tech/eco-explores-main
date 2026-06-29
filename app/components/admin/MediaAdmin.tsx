'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Copy, Plus, Trash2, Upload, X } from 'lucide-react';
import { ImageFrame } from '@/components/ImageFrame';
import { apiClient, FallbackError } from '@/lib/api-client';
import { validateFile } from '@/lib/media/upload';
import { uploadWithProgress } from '@/lib/media/upload-with-progress';
import { createClient } from '@/lib/supabase/browser';
import { useToast } from './Toast';
import { useConfirm } from './ConfirmDialog';
import type { Destination, MediaItem, SectionTag } from '@/lib/types';

interface FileUploadState {
  file: File;
  progress: number;
  status: 'pending' | 'uploading' | 'success' | 'error';
  error?: string;
  resultUrl?: string;
}

export function MediaAdmin() {
  const [items, setItems] = useState<MediaItem[]>([]);
  const [source, setSource] = useState('Loading...');
  const [section, setSection] = useState<SectionTag | 'all'>('all');
  const [draft, setDraft] = useState({ url: '', filename: '', altText: '', sectionTag: 'gallery' as SectionTag, destination: 'general' as Destination });
  const [uploads, setUploads] = useState<FileUploadState[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [previewImage, setPreviewImage] = useState<MediaItem | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const toast = useToast();
  const { confirm } = useConfirm();

  useEffect(() => {
    apiClient.media().then((media) => {
      setItems(media);
      setSource('Supabase when configured, local fallback otherwise');
    });
  }, []);

  const visible = useMemo(() => items.filter((item: MediaItem) => section === 'all' || item.sectionTag === section), [items, section]);

  function saveLocal(next: MediaItem[]) {
    setItems(next);
  }

  async function addByUrl() {
    if (!draft.url) return;
    const item: MediaItem = {
      id: `media-${Date.now()}`,
      filename: draft.filename || 'external-image.jpg',
      url: draft.url,
      sourceType: 'url',
      altText: draft.altText || draft.filename || 'EcoExplores image',
      sectionTag: draft.sectionTag,
      destination: draft.destination,
      isActive: true,
      sortOrder: items.length + 1,
      createdAt: new Date().toISOString()
    };
    try {
      const saved = await apiClient.saveMedia(item);
      saveLocal([saved, ...items]);
      setDraft({ ...draft, url: '', filename: '', altText: '' });
      toast.success('Image added');
    } catch (err) {
      if (err instanceof FallbackError) {
        // Still update UI with local copy but warn user
        saveLocal([item, ...items]);
        setDraft({ ...draft, url: '', filename: '', altText: '' });
        toast.error('Image saved locally only — server save failed. It may not persist.');
      } else {
        toast.error(err instanceof Error ? err.message : 'Failed to add image');
      }
    }
  }

  async function updateMedia(id: string, patch: Partial<MediaItem>) {
    const current = items.find((item: MediaItem) => item.id === id);
    try {
      const nextItem = await apiClient.updateMedia(id, patch);
      saveLocal(items.map((item: MediaItem) => (item.id === id ? (nextItem ?? { ...current, ...patch } as MediaItem) : item)));
    } catch (err) {
      // Update UI optimistically but warn about server failure
      saveLocal(items.map((item: MediaItem) => (item.id === id ? { ...current, ...patch } as MediaItem : item)));
      if (err instanceof FallbackError) {
        toast.error('Changes saved locally only — server update failed.');
      } else {
        toast.error(err instanceof Error ? err.message : 'Failed to update media');
      }
    }
  }

  async function deleteMedia(id: string) {
    const ok = await confirm({
      title: 'Delete Image',
      message: 'This image will be permanently removed. This cannot be undone.',
      confirmText: 'Delete',
      destructive: true,
    });
    if (!ok) return;
    try {
      await apiClient.deleteMedia(id);
      saveLocal(items.filter((media: MediaItem) => media.id !== id));
      toast.success('Image deleted');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete image. It may be in use by a package.');
    }
  }

  const handleFiles = useCallback(async (files: FileList | File[]) => {
    const fileArray = Array.from(files);
    const newUploads: FileUploadState[] = [];

    for (const file of fileArray) {
      const error = validateFile(file);
      if (error) {
        newUploads.push({ file, progress: 0, status: 'error', error });
      } else {
        newUploads.push({ file, progress: 0, status: 'pending' });
      }
    }

    setUploads((prev: FileUploadState[]) => [...newUploads, ...prev]);

    // Process valid uploads using XHR for real progress tracking
    const supabase = createClient();
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData?.session?.access_token;
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;

    for (let i = 0; i < newUploads.length; i++) {
      const upload = newUploads[i];
      if (upload.status === 'error') continue;

      // Generate safe storage path
      const timestamp = Date.now();
      const safeName = upload.file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const storagePath = `${timestamp}_${safeName}`;

      // Mark as uploading
      setUploads((prev: FileUploadState[]) =>
        prev.map((u: FileUploadState) => (u.file === upload.file ? { ...u, status: 'uploading' as const, progress: 0 } : u))
      );

      let uploadError: string | undefined;

      if (token) {
        // Use XHR-based upload for real progress tracking
        const result = await uploadWithProgress(
          upload.file,
          storagePath,
          supabaseUrl,
          token,
          (percent) => {
            setUploads((prev: FileUploadState[]) =>
              prev.map((u: FileUploadState) =>
                u.file === upload.file ? { ...u, progress: percent } : u
              )
            );
          }
        );
        uploadError = result.error;
      } else {
        // Fallback: use Supabase SDK (no granular progress)
        setUploads((prev: FileUploadState[]) =>
          prev.map((u: FileUploadState) =>
            u.file === upload.file ? { ...u, progress: 10 } : u
          )
        );
        const { error } = await supabase.storage
          .from('ecoexplores-media')
          .upload(storagePath, upload.file, { cacheControl: '31536000', upsert: false });
        if (error) uploadError = error.message;
      }

      if (!uploadError) {
        // Get public URL
        const { data: urlData } = supabase.storage
          .from('ecoexplores-media')
          .getPublicUrl(storagePath);

        setUploads((prev: FileUploadState[]) =>
          prev.map((u: FileUploadState) =>
            u.file === upload.file
              ? { ...u, status: 'success' as const, progress: 100, resultUrl: urlData.publicUrl }
              : u
          )
        );

        // Create DB record with metadata from sidebar form
        const mediaItem: MediaItem = {
          id: `media-${Date.now()}-${i}`,
          filename: upload.file.name,
          url: urlData.publicUrl,
          sourceType: 'upload',
          altText: draft.altText || upload.file.name.replace(/\.[^.]+$/, ''),
          sectionTag: draft.sectionTag,
          destination: draft.destination,
          isActive: true,
          sortOrder: items.length + i + 1,
          createdAt: new Date().toISOString(),
        };
        try {
          const saved = await apiClient.saveMedia(mediaItem);
          setItems((prev: MediaItem[]) => [saved, ...prev]);
          toast.success(`Uploaded: ${upload.file.name}`);
        } catch (err) {
          // File uploaded to storage but DB record failed
          setItems((prev: MediaItem[]) => [mediaItem, ...prev]);
          if (err instanceof FallbackError) {
            toast.error(`${upload.file.name}: uploaded but DB save failed — metadata saved locally only.`);
          } else {
            toast.error(`${upload.file.name}: uploaded but failed to save record.`);
          }
        }
      } else {
        setUploads((prev: FileUploadState[]) =>
          prev.map((u: FileUploadState) =>
            u.file === upload.file
              ? { ...u, status: 'error' as const, error: uploadError }
              : u
          )
        );
      }
    }
  }, [draft.sectionTag, draft.destination, draft.altText, items.length, toast]);

  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files.length > 0) {
      handleFiles(e.dataTransfer.files);
    }
  }, [handleFiles]);

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
  }, []);

  const dismissUpload = (file: File) => {
    setUploads((prev: FileUploadState[]) => prev.filter((u: FileUploadState) => u.file !== file));
  };

  return (
    <div>
      <span className="eyebrow">Media library</span>
      <h1 className="mt-2 font-display text-display-sm text-forest">Manage every public image</h1>
      <p className="mt-2 text-sm text-trail">{source}</p>

      {/* Drag-and-drop upload zone */}
      <div
        className={`mt-6 rounded-card border-2 border-dashed p-8 text-center transition-colors duration-300 ${
          dragOver
            ? 'border-teal bg-teal/5'
            : 'border-forest/20 hover:border-teal/50'
        }`}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
      >
        <Upload className="mx-auto text-teal" size={32} />
        <p className="mt-3 font-display text-lg text-forest">
          Drag & drop images here
        </p>
        <p className="mt-1 text-sm text-trail">
          JPEG, PNG, WebP, AVIF — up to 10MB each
        </p>
        <button
          className="btn-secondary mt-4"
          onClick={() => fileInputRef.current?.click()}
        >
          <Plus size={16} /> Choose Files
        </button>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp,image/avif"
          className="hidden"
          onChange={(e) => {
            if (e.target.files && e.target.files.length > 0) {
              handleFiles(e.target.files);
              e.target.value = '';
            }
          }}
        />
      </div>

      {/* Upload progress list */}
      {uploads.length > 0 && (
        <div className="mt-4 grid gap-2">
          {uploads.map((upload, idx) => (
            <div
              key={`${upload.file.name}-${idx}`}
              className="flex items-center gap-3 rounded-card border border-forest/10 bg-white p-3"
            >
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-bold text-forest">{upload.file.name}</div>
                {upload.status === 'uploading' && (
                  <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-forest/10">
                    <div
                      className="h-full rounded-full bg-teal transition-all duration-300"
                      style={{ width: `${upload.progress}%` }}
                    />
                  </div>
                )}
                {upload.status === 'error' && (
                  <p className="mt-1 text-xs text-terra">{upload.error}</p>
                )}
                {upload.status === 'success' && (
                  <p className="mt-1 text-xs text-teal">Uploaded successfully</p>
                )}
              </div>
              <button
                onClick={() => dismissUpload(upload.file)}
                className="shrink-0 text-trail hover:text-terra"
                aria-label="Dismiss"
              >
                <X size={16} />
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="mt-8 grid gap-6 xl:grid-cols-[320px_1fr]">
        <aside className="card h-fit p-5">
          <label>
            <span className="label">Section Filter</span>
            <select className="field" value={section} onChange={(e) => setSection(e.target.value as SectionTag | 'all')}>
              <option value="all">All</option>
              {['hero', 'gallery', 'package', 'destination', 'team', 'blog'].map((tag) => (
                <option key={tag}>{tag}</option>
              ))}
            </select>
          </label>

          <div className="mt-6 border-t border-forest/10 pt-6">
            <h2 className="font-display text-lg text-forest">Upload Settings</h2>
            <div className="mt-4 grid gap-3">
              <label>
                <span className="label">Section Tag</span>
                <select className="field" value={draft.sectionTag} onChange={(e) => setDraft({ ...draft, sectionTag: e.target.value as SectionTag })}>
                  {['hero', 'gallery', 'package', 'destination', 'team', 'blog'].map((tag) => (
                    <option key={tag}>{tag}</option>
                  ))}
                </select>
              </label>
              <label>
                <span className="label">Destination</span>
                <select className="field" value={draft.destination} onChange={(e) => setDraft({ ...draft, destination: e.target.value as Destination })}>
                  {['general', 'himachal', 'uttarakhand', 'ladakh'].map((d) => (
                    <option key={d}>{d}</option>
                  ))}
                </select>
              </label>
              <label>
                <span className="label">Alt Text</span>
                <input
                  className="field"
                  placeholder="Describe the image (optional)"
                  value={draft.altText}
                  onChange={(e) => setDraft({ ...draft, altText: e.target.value })}
                />
              </label>
            </div>
          </div>

          <div className="mt-6 border-t border-forest/10 pt-6">
            <h2 className="font-display text-lg text-forest">Add by URL</h2>
            <div className="mt-4 grid gap-3">
              <input className="field" placeholder="Image URL" value={draft.url} onChange={(e) => setDraft({ ...draft, url: e.target.value })} />
              <input className="field" placeholder="Filename" value={draft.filename} onChange={(e) => setDraft({ ...draft, filename: e.target.value })} />
              <input className="field" placeholder="Alt text" value={draft.altText} onChange={(e) => setDraft({ ...draft, altText: e.target.value })} />
              <button className="btn-primary" onClick={addByUrl}><Plus size={16} /> Add Image</button>
            </div>
          </div>
        </aside>

        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visible.map((item) => (
            <article key={item.id} className="card overflow-hidden">
              <div className="relative h-56 cursor-pointer" onClick={() => setPreviewImage(item)}>
                <ImageFrame src={item.url} alt={item.altText} destination={item.destination} />
                <div className="absolute inset-0 flex items-center justify-center bg-black/0 opacity-0 transition-all hover:bg-black/30 hover:opacity-100">
                  <span className="rounded-btn bg-white/90 px-3 py-1.5 text-xs font-bold text-forest">Preview</span>
                </div>
              </div>
              <div className="p-4">
                <div className="truncate font-bold text-forest">{item.filename}</div>
                <div className="mt-1 font-mono text-[10px] uppercase tracking-[0.12em] text-teal">{item.sectionTag} - {item.destination}</div>
                <label className="mt-3 block">
                  <span className="text-[11px] font-medium text-trail">Alt text</span>
                  <input
                    className="field mt-1 text-xs"
                    value={item.altText}
                    onChange={(e) => updateMedia(item.id, { altText: e.target.value })}
                    placeholder="Describe the image"
                  />
                </label>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <label>
                    <span className="text-[11px] font-medium text-trail">Section</span>
                    <select
                      className="field mt-1 text-xs"
                      value={item.sectionTag}
                      onChange={(e) => updateMedia(item.id, { sectionTag: e.target.value as SectionTag })}
                    >
                      {['hero', 'gallery', 'package', 'destination', 'team', 'blog'].map((tag) => (
                        <option key={tag}>{tag}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    <span className="text-[11px] font-medium text-trail">Destination</span>
                    <select
                      className="field mt-1 text-xs"
                      value={item.destination}
                      onChange={(e) => updateMedia(item.id, { destination: e.target.value as Destination })}
                    >
                      {['general', 'himachal', 'uttarakhand', 'ladakh'].map((d) => (
                        <option key={d}>{d}</option>
                      ))}
                    </select>
                  </label>
                </div>
                <label className="mt-3 flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={item.isActive} onChange={(e) => updateMedia(item.id, { isActive: e.target.checked })} /> Active
                </label>
                <div className="mt-4 flex gap-2">
                  <button className="inline-flex items-center gap-1.5 rounded-btn bg-forest/5 px-3 py-2 text-[11px] font-medium text-forest transition-colors hover:bg-forest/10" onClick={() => { navigator.clipboard?.writeText(item.url); toast.success('URL copied'); }}><Copy size={13} /> Copy URL</button>
                  <button className="inline-flex items-center gap-1.5 rounded-btn bg-red-50 px-3 py-2 text-[11px] font-medium text-red-600 transition-colors hover:bg-red-100" onClick={() => deleteMedia(item.id)}><Trash2 size={13} /> Delete</button>
                </div>
              </div>
            </article>
          ))}
        </section>
      </div>

      {previewImage && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-8"
          onClick={() => setPreviewImage(null)}
        >
          <button
            className="absolute right-6 top-6 text-white hover:text-gold"
            onClick={() => setPreviewImage(null)}
            aria-label="Close preview"
          >
            <X size={32} />
          </button>
          <div className="relative max-h-[85vh] max-w-[90vw]" onClick={e => e.stopPropagation()}>
            <img
              src={previewImage.url}
              alt={previewImage.altText}
              className="max-h-[85vh] max-w-[90vw] rounded-card object-contain"
            />
            <div className="absolute bottom-0 left-0 right-0 rounded-b-card bg-black/70 p-4 text-white">
              <div className="font-bold">{previewImage.filename}</div>
              <div className="mt-1 text-sm text-white/70">{previewImage.sectionTag} · {previewImage.destination} · {previewImage.altText}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
