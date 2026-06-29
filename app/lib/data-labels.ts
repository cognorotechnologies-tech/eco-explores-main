import type { Destination } from './types';

/**
 * Static destination labels — safe for client and server components.
 * No database access required.
 */
export const destinationLabels: Record<Destination, string> = {
  himachal: 'Himachal Pradesh',
  uttarakhand: 'Uttarakhand',
  ladakh: 'Leh Ladakh',
  general: 'General',
};

/**
 * Gradient fallback for when no image is available.
 * Pure utility — no database access required.
 */
export function getImageFallback(destination?: Destination): string {
  const gradients: Record<Destination, string> = {
    himachal: 'linear-gradient(135deg, #2C5F4A 0%, #1A3D2B 100%)',
    uttarakhand: 'linear-gradient(135deg, #4A3728 0%, #6B4C35 100%)',
    ladakh: 'linear-gradient(135deg, #1F3A5C 0%, #2D5A8E 100%)',
    general: 'linear-gradient(135deg, #2C3E35 0%, #1A2420 100%)',
  };
  return gradients[destination ?? 'general'];
}
