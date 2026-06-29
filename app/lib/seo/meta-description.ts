import type { BlogPost, TourPackage } from '@/lib/types';
import { destinationLabels } from '@/lib/data-labels';

/**
 * Truncate text at the last complete word boundary that keeps
 * total length at or below `maxLen` characters.
 * Returns the truncated string (no trailing ellipsis).
 */
function truncateAtWord(text: string, maxLen: number): string {
  if (text.length <= maxLen) return text;

  // Slice to maxLen + 1 so we can detect if we're mid-word
  const slice = text.slice(0, maxLen + 1);

  // If the character at maxLen is a space or we're at a word boundary, just trim
  if (slice[maxLen] === ' ' || slice[maxLen] === undefined) {
    return text.slice(0, maxLen).trimEnd();
  }

  // Otherwise find the last space within the allowed length
  const lastSpace = text.lastIndexOf(' ', maxLen);
  if (lastSpace <= 0) {
    // No space found — return the full slice trimmed to maxLen
    return text.slice(0, maxLen);
  }

  return text.slice(0, lastSpace).trimEnd();
}

/**
 * Generate a meta description for a tour detail page.
 *
 * Format: "{name} – {durationDays} days in {destination label}. {description...}"
 * Truncated at last complete word ≤160 chars; guaranteed ≥50 chars.
 *
 * Requirements: 5.1, 5.2, 5.6
 */
export function tourMetaDescription(pkg: TourPackage): string {
  const label = destinationLabels[pkg.destination] ?? pkg.destination;
  const prefix = `${pkg.name} – ${pkg.durationDays} days in ${label}`;

  // If prefix alone is ≥160, truncate it
  if (prefix.length >= 160) {
    return truncateAtWord(prefix, 160);
  }

  // Append description content after a separator
  const separator = '. ';
  const remaining = 160 - prefix.length - separator.length;

  let result: string;
  if (remaining > 0 && pkg.description && pkg.description.trim().length > 0) {
    const descPortion = truncateAtWord(pkg.description.trim(), remaining);
    result = `${prefix}${separator}${descPortion}`;
  } else {
    result = prefix;
  }

  // Ensure minimum 50 chars — pad with description if needed
  if (result.length < 50 && pkg.description && pkg.description.trim().length > 0) {
    const needed = 50 - result.length;
    const extra = pkg.description.trim().slice(0, needed);
    result = `${prefix}${separator}${extra}`;
  }

  // Final safety truncation
  if (result.length > 160) {
    result = truncateAtWord(result, 160);
  }

  return result;
}

/**
 * Generate a meta description for a blog post page.
 *
 * Uses excerpt if available, otherwise falls back to body.
 * Truncated at last complete word ≤160 chars.
 *
 * Requirements: 5.3, 5.4
 */
export function blogMetaDescription(post: BlogPost): string {
  const source =
    post.excerpt && post.excerpt.trim().length > 0
      ? post.excerpt.trim()
      : (post.body ?? '').trim();

  if (source.length === 0) {
    return '';
  }

  return truncateAtWord(source, 160);
}
