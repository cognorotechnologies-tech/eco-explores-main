'use client';

import Image from 'next/image';
import { getImageFallback } from '@/lib/data-labels';
import type { Destination } from '@/lib/types';

type Props = {
  /** Pre-resolved image URL (preferred in production) */
  src?: string | null;
  /** Legacy: image ID (only works if src is also provided or URL is passed as imageId) */
  imageId?: string | null;
  alt?: string;
  priority?: boolean;
  loading?: 'eager' | 'lazy';
  destination?: Destination;
  className?: string;
  /** Responsive sizes attribute for the underlying Next.js Image component */
  sizes?: string;
};

export function ImageFrame({ src, imageId, alt = '', priority = false, loading, destination, className = '', sizes = '(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw' }: Props) {
  // Use src if provided, otherwise treat imageId as a direct URL if it looks like one
  const url = src ?? (imageId && imageId.startsWith('http') ? imageId : null);

  if (!url) {
    return (
      <div
        className={`absolute inset-0 ${className}`}
        style={{ background: getImageFallback(destination) }}
      />
    );
  }

  return (
    <Image
      src={url}
      alt={alt}
      fill
      sizes={sizes}
      className={`object-cover ${className}`}
      priority={priority}
      {...(!priority && loading ? { loading } : {})}
    />
  );
}
