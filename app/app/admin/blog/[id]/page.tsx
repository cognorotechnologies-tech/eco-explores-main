'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { BlogEditor } from '@/components/admin/BlogEditor';
import type { BlogPost } from '@/lib/types';

export default function EditBlogPostPage() {
  const params = useParams();
  const id = params.id as string;

  const [post, setPost] = useState<BlogPost | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/admin/blog')
      .then((res) => {
        if (!res.ok) throw new Error('Failed to fetch blog posts');
        return res.json();
      })
      .then(({ data }) => {
        const found = (data as BlogPost[]).find((p) => p.id === id);
        if (!found) throw new Error('Post not found');
        setPost(found);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <p className="text-trail">Loading post...</p>
      </div>
    );
  }

  if (error || !post) {
    return (
      <div className="rounded-card border border-red-200 bg-red-50 p-6 text-center">
        <p className="text-red-700">{error ?? 'Post not found'}</p>
      </div>
    );
  }

  return <BlogEditor post={post} />;
}
