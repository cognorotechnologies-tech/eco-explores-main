'use client';

import { useEffect, useState } from 'react';
import { Check, Eye } from 'lucide-react';
import { ImageFrame } from '@/components/ImageFrame';
import { apiClient } from '@/lib/api-client';
import type { MediaItem } from '@/lib/types';

interface SingleSelectProps {
  value?: string;
  onSelect: (id: string) => void;
  multiple?: false;
  selectedIds?: never;
  onToggle?: never;
}

interface MultiSelectProps {
  multiple: true;
  selectedIds: string[];
  onToggle: (id: string) => void;
  value?: never;
  onSelect?: never;
}

type MediaLibraryPickerProps = SingleSelectProps | MultiSelectProps;

export function MediaLibraryPicker(props: MediaLibraryPickerProps) {
  const [media, setMedia] = useState<MediaItem[]>([]);

  useEffect(() => {
    apiClient.media().then(setMedia);
  }, []);

  const isMulti = props.multiple === true;

  function isSelected(itemId: string): boolean {
    if (isMulti) {
      return props.selectedIds.includes(itemId);
    }
    return props.value === itemId;
  }

  function handleClick(itemId: string) {
    if (isMulti) {
      props.onToggle(itemId);
    } else {
      props.onSelect(itemId);
    }
  }

  const selectedCount = isMulti ? props.selectedIds.length : 0;

  return (
    <div>
      {isMulti && selectedCount > 0 && (
        <div className="mb-2 text-xs text-teal font-medium">
          {selectedCount} image{selectedCount !== 1 ? 's' : ''} selected
        </div>
      )}
      <div className="grid max-h-80 grid-cols-2 gap-2 overflow-auto rounded-card border border-forest/10 bg-cream p-2 md:grid-cols-3">
        {media.filter((item) => item.isActive).map((item) => {
          const selected = isSelected(item.id);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleClick(item.id)}
              className={`group relative h-28 overflow-hidden rounded-lg transition-all duration-200 ${
                selected
                  ? 'ring-3 ring-teal ring-offset-2 ring-offset-cream scale-[0.97]'
                  : 'border-2 border-transparent hover:border-forest/20'
              }`}
            >
              <ImageFrame src={item.url} alt={item.altText} destination={item.destination} />

              {/* Selected overlay */}
              {selected && (
                <div className="absolute inset-0 bg-teal/20">
                  <div className="absolute top-2 left-2 flex h-6 w-6 items-center justify-center rounded-full bg-teal shadow-md">
                    <Check size={14} className="text-white" strokeWidth={3} />
                  </div>
                </div>
              )}

              {/* Preview eye icon */}
              <a
                href={item.url}
                target="_blank"
                rel="noopener"
                className="absolute top-1 right-1 rounded bg-white/80 p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                onClick={e => e.stopPropagation()}
              >
                <Eye size={12} />
              </a>

              {/* Filename label */}
              <span className={`absolute bottom-1 left-1 right-1 truncate rounded px-2 py-1 text-left text-[10px] text-white ${
                selected ? 'bg-teal/90' : 'bg-deep/70'
              }`}>
                {selected ? '✓ ' : ''}{item.filename}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
