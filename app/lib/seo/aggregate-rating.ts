/**
 * Computes an AggregateRating schema object from an array of testimonial ratings.
 *
 * @param ratings - Array of integer ratings (1–5)
 * @returns AggregateRating schema object, or undefined if the array is empty
 */
export function computeAggregateRating(
  ratings: number[]
): {
  '@type': 'AggregateRating';
  ratingValue: number;
  reviewCount: number;
  bestRating: number;
  worstRating: number;
} | undefined {
  if (ratings.length === 0) {
    return undefined;
  }

  const sum = ratings.reduce((acc, r) => acc + r, 0);
  const mean = sum / ratings.length;
  const ratingValue = Math.round(mean * 10) / 10;

  return {
    '@type': 'AggregateRating',
    ratingValue,
    reviewCount: ratings.length,
    bestRating: 5,
    worstRating: 1,
  };
}
