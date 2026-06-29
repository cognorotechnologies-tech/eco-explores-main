'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Plus, Pencil } from 'lucide-react';
import { destinationLabels } from '@/lib/data-labels';
import type { BlogPost } from '@/lib/types';

export function BlogAdmin() {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/admin/blog')
      .then((res) => {
        if (!res.ok) throw new Error('Failed to fetch blog posts');
        return res.json();
      })
      .then(({ data }) => setPosts(data ?? []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  // Sort: drafts first, then by publishedAt descending
  const sorted = useMemo(() => {
    return [...posts].sort((a, b) => {
      const aDraft = !a.publishedAt;
      const bDraft = !b.publishedAt;
      if (aDraft && !bDraft) return -1;
      if (!aDraft && bDraft) return 1;
      // Both published or both draft — sort by publishedAt descending
      const aDate = a.publishedAt ? new Date(a.publishedAt).getTime() : 0;
      const bDate = b.publishedAt ? new Date(b.publishedAt).getTime() : 0;
      return bDate - aDate;
    });
  }, [posts]);

  return (
    <div>
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <span className="eyebrow">Content</span>
          <h1 className="mt-2 font-display text-display-sm text-forest">Blog Posts</h1>
          <p className="mt-2 text-sm text-trail">
            {loading ? 'Loading...' : `${posts.length} post${posts.length !== 1 ? 's' : ''}`}
          </p>
        </div>
        <Link
          href="/admin/blog/new"
          className="inline-flex items-center gap-2 rounded-card bg-forest px-5 py-3 text-sm font-medium text-white hover:bg-forest/90 transition-colors"
        >
          <Plus size={16} />
          New Post
        </Link>
      </div>

      {error && (
        <div className="mt-6 rounded-card border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {!loading && !error && posts.length === 0 && (
        <div className="mt-8 rounded-card border border-forest/10 bg-white p-10 text-center">
          <p className="text-trail">No blog posts yet. Create your first post to get started.</p>
        </div>
      )}

      {sorted.length > 0 && (
        <div className="mt-8 overflow-hidden rounded-card border border-forest/10 bg-white">
          <table className="w-full min-w-[700px] text-left text-sm">
            <thead className="bg-cream font-mono text-[10px] uppercase tracking-[0.14em] text-trail">
              <tr>
                <th className="p-4">Title</th>
                <th>Status</th>
                <th>Category</th>
                <th>Published</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((post) => {
                const isDraft = !post.publishedAt;
                return (
                  <tr key={post.id} className="border-t border-forest/10">
                    <td className="p-4">
                      <div className="font-bold text-forest">{post.title}</div>
                      <div className="text-xs text-trail">/blog/{post.slug}</div>
                    </td>
                    <td>
                      {isDraft ? (
                        <span className="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700">
                          Draft
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-full bg-green-50 px-2.5 py-0.5 text-xs font-medium text-green-700">
                          Published
                        </span>
                      )}
                    </td>
                    <td>{destinationLabels[post.category] ?? post.category}</td>
                    <td className="text-trail">
                      {post.publishedAt
                        ? new Date(post.publishedAt).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })
                        : '—'}
                    </td>
                    <td>
                      <Link
                        href={`/admin/blog/${post.id}`}
                        className="inline-flex items-center gap-1.5 text-teal hover:text-teal/80 transition-colors"
                      >
                        <Pencil size={14} />
                        Edit
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
