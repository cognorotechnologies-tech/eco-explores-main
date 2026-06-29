'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Save, AlertTriangle } from 'lucide-react';
import { destinationLabels } from '@/lib/data-labels';
import { MediaLibraryPicker } from './MediaLibraryPicker';
import type { BlogPost, Destination } from '@/lib/types';

export interface BlogEditorProps {
  post?: BlogPost;
}

const CATEGORIES: Destination[] = ['himachal', 'uttarakhand', 'ladakh', 'general'];

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

export function BlogEditor({ post }: BlogEditorProps) {
  const router = useRouter();
  const isEditing = Boolean(post);

  const [title, setTitle] = useState(post?.title ?? '');
  const [slug, setSlug] = useState(post?.slug ?? '');
  const [category, setCategory] = useState<Destination>(post?.category ?? 'general');
  const [excerpt, setExcerpt] = useState(post?.excerpt ?? '');
  const [body, setBody] = useState(post?.body ?? '');
  const [coverImageId, setCoverImageId] = useState(post?.coverImageId ?? '');
  const [readTime, setReadTime] = useState(post?.readTime ?? '');
  const [isPublished, setIsPublished] = useState(Boolean(post?.publishedAt));

  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
  const [showSlugWarning, setShowSlugWarning] = useState(false);
  const [titleError, setTitleError] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [revalidationMsg, setRevalidationMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Track original slug for published posts
  const originalSlug = post?.slug ?? '';
  const isPublishedPost = Boolean(post?.publishedAt);

  // Auto-generate slug from title when not manually edited
  useEffect(() => {
    if (!slugManuallyEdited) {
      setSlug(slugify(title));
    }
  }, [title, slugManuallyEdited]);

  // Show slug-change warning for published posts
  useEffect(() => {
    if (isPublishedPost && slug !== originalSlug && slug !== '') {
      setShowSlugWarning(true);
    } else {
      setShowSlugWarning(false);
    }
  }, [slug, isPublishedPost, originalSlug]);

  function handleSlugChange(value: string) {
    setSlugManuallyEdited(true);
    setSlug(value);
  }

  async function handleSave() {
    // Validate required title
    if (!title.trim()) {
      setTitleError('Title is required');
      return;
    }
    setTitleError('');
    setSaveError(null);
    setSaving(true);

    const postData: Record<string, unknown> = {
      title: title.trim(),
      slug: slug || slugify(title),
      category,
      excerpt: excerpt.trim(),
      body,
      coverImageId,
      readTime: readTime.trim(),
      publishedAt: isPublished ? (post?.publishedAt || new Date().toISOString()) : null,
    };

    if (post?.id) {
      postData.id = post.id;
    }

    try {
      const method = isEditing ? 'PUT' : 'POST';
      const res = await fetch('/api/admin/blog', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(postData),
      });

      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(errBody.error ?? `Save failed: ${res.status}`);
      }

      const { data } = await res.json();

      // Trigger revalidation if published
      if (data.publishedAt) {
        const paths = ['/', '/blog', `/blog/${data.slug}`];
        try {
          const revalRes = await fetch('/api/admin/revalidate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ paths }),
          });
          if (revalRes.ok) {
            const { revalidated, errors } = await revalRes.json();
            if (errors?.length > 0) {
              setRevalidationMsg({ type: 'error', text: 'Content saved but public pages may be stale' });
            } else {
              setRevalidationMsg({ type: 'success', text: `Pages refreshed: ${revalidated.join(', ')}` });
            }
          } else {
            setRevalidationMsg({ type: 'error', text: 'Content saved but public pages may be stale' });
          }
        } catch {
          setRevalidationMsg({ type: 'error', text: 'Content saved but public pages may be stale' });
        }
      }

      // Navigate to the edit page for the saved post
      if (!isEditing && data.id) {
        router.push(`/admin/blog/${data.id}`);
      }

      setTimeout(() => setRevalidationMsg(null), 5000);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to save post');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <span className="eyebrow">{isEditing ? 'Edit post' : 'New post'}</span>
          <h1 className="mt-2 font-display text-display-sm text-forest">
            {isEditing ? 'Edit Blog Post' : 'Create Blog Post'}
          </h1>
        </div>
        <button
          className="btn-primary inline-flex items-center gap-2"
          onClick={handleSave}
          disabled={saving}
        >
          <Save size={16} />
          {saving ? 'Saving...' : 'Save Post'}
        </button>
      </div>

      {saveError && (
        <div className="mt-4 rounded-card border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {saveError}
        </div>
      )}

      {revalidationMsg && (
        <p className={`mt-3 text-sm ${revalidationMsg.type === 'success' ? 'text-teal' : 'text-red-600'}`}>
          {revalidationMsg.text}
        </p>
      )}

      <section className="card mt-8 p-6">
        <div className="grid gap-4 md:grid-cols-2">
          {/* Title */}
          <label className="md:col-span-2">
            <span className="label">
              Title <span className="text-red-500">*</span>
            </span>
            <input
              className={`field ${titleError ? 'border-red-400' : ''}`}
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (titleError) setTitleError('');
              }}
              maxLength={120}
              placeholder="Enter post title"
            />
            <span className="mt-1 flex justify-between text-xs text-trail">
              {titleError && <span className="text-red-500">{titleError}</span>}
              <span className="ml-auto">{title.length}/120</span>
            </span>
          </label>

          {/* Slug */}
          <label className="md:col-span-2">
            <span className="label">Slug</span>
            <input
              className="field"
              value={slug}
              onChange={(e) => handleSlugChange(e.target.value)}
              maxLength={200}
              placeholder={slugify(title) || 'auto-generated-from-title'}
            />
            <span className="mt-1 flex justify-between text-xs text-trail">
              <span>/blog/{slug || slugify(title) || '...'}</span>
              <span>{slug.length}/200</span>
            </span>
            {showSlugWarning && (
              <div className="mt-2 flex items-start gap-2 rounded-card border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                <AlertTriangle size={16} className="mt-0.5 shrink-0" />
                <span>
                  Changing the slug of a published post will break existing links to{' '}
                  <code className="rounded bg-amber-100 px-1 py-0.5 text-xs">/blog/{originalSlug}</code>
                </span>
              </div>
            )}
          </label>

          {/* Category */}
          <label>
            <span className="label">Category</span>
            <select
              className="field"
              value={category}
              onChange={(e) => setCategory(e.target.value as Destination)}
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {destinationLabels[cat]}
                </option>
              ))}
            </select>
          </label>

          {/* Read Time */}
          <label>
            <span className="label">Read Time</span>
            <input
              className="field"
              value={readTime}
              onChange={(e) => setReadTime(e.target.value)}
              placeholder="e.g. 5 min read"
            />
          </label>
        </div>

        {/* Excerpt */}
        <label className="mt-4 block">
          <span className="label">Excerpt</span>
          <textarea
            className="field min-h-20"
            value={excerpt}
            onChange={(e) => setExcerpt(e.target.value)}
            maxLength={300}
            placeholder="Short summary for listings and SEO"
          />
          <span className="mt-1 block text-right text-xs text-trail">{excerpt.length}/300</span>
        </label>

        {/* Body (Markdown) */}
        <label className="mt-4 block">
          <span className="label">Body (Markdown)</span>
          <textarea
            className="field min-h-64 font-mono text-sm"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Write your post content in Markdown..."
          />
        </label>

        {/* Cover Image */}
        <div className="mt-5">
          <span className="label">Cover Image</span>
          <MediaLibraryPicker
            value={coverImageId}
            onSelect={(id) => setCoverImageId(id)}
          />
        </div>

        {/* Publish Toggle */}
        <div className="mt-5 flex items-center gap-3">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={isPublished}
              onChange={(e) => setIsPublished(e.target.checked)}
            />
            <span className="text-sm font-medium text-forest">
              {isPublished ? 'Published' : 'Draft'}
            </span>
          </label>
          {isPublished && !post?.publishedAt && (
            <span className="text-xs text-trail">Will be published with current date</span>
          )}
          {isPublished && post?.publishedAt && (
            <span className="text-xs text-trail">
              Published {new Date(post.publishedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
            </span>
          )}
        </div>

        {/* Mobile save button */}
        <button
          className="btn-primary mt-6 w-full md:hidden"
          onClick={handleSave}
          disabled={saving}
        >
          <Save size={16} />
          {saving ? 'Saving...' : 'Save Post'}
        </button>
      </section>
    </div>
  );
}
