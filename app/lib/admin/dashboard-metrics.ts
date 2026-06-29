import type { Destination, QuoteStatus, AdminRole } from '@/lib/types';
import type {
  QuoteWithPackage,
  ConsultationBooking,
  ActivityLogWithActor,
} from '@/lib/admin/dashboard-data';

// --- Exported Interfaces ---

export interface PipelineGroup {
  status: QuoteStatus;
  count: number;
  estimatedRevenue: number;
}

export interface DestinationRevenue {
  destination: Destination;
  revenue: number;
  percentage: number;
}

export interface DailyQuoteCount {
  date: string;
  dayLabel: string;
  count: number;
}

export interface UTMGroup {
  source: string;
  count: number;
}

// --- Constants ---

export const DEFAULT_PRICE_PER_PERSON = 5000;

// --- Status sequence ---

const STATUS_SEQUENCE: QuoteStatus[] = ['new', 'contacted', 'quoted', 'confirmed'];

// --- All widgets available ---

const ALL_WIDGETS = [
  'pipeline-counts',
  'revenue',
  'conversion-rate',
  'response-time',
  'sla-alerts',
  'consultations',
  'activity',
  'quick-actions',
  'quote-volume-chart',
  'destination-revenue',
  'utm-breakdown',
  'subscribers',
];

const EMPLOYEE_EXCLUDED_WIDGETS = [
  'revenue',
  'conversion-rate',
  'utm-breakdown',
  'destination-revenue',
];

// --- Pure Aggregation Functions ---

/**
 * Group quotes by pipeline status, calculating count and estimated revenue per group.
 * Revenue = sum of (groupSize × packagePriceFrom) per quote, using defaultPricePerPerson when packagePriceFrom is null.
 */
export function groupByPipelineStatus(
  quotes: QuoteWithPackage[],
  defaultPricePerPerson: number
): PipelineGroup[] {
  const allStatuses: QuoteStatus[] = ['new', 'contacted', 'quoted', 'confirmed', 'cancelled'];
  const groups: Map<QuoteStatus, PipelineGroup> = new Map();

  for (const status of allStatuses) {
    groups.set(status, { status, count: 0, estimatedRevenue: 0 });
  }

  for (const quote of quotes) {
    const group = groups.get(quote.status);
    if (group) {
      group.count += 1;
      const pricePerPerson = quote.packagePriceFrom ?? defaultPricePerPerson;
      group.estimatedRevenue += quote.groupSize * pricePerPerson;
    }
  }

  return allStatuses.map((s) => groups.get(s)!);
}

/**
 * Calculate conversion rate as (confirmed count / total) × 100, bounded [0, 100].
 */
export function calculateConversionRate(quotes: QuoteWithPackage[]): number {
  if (quotes.length === 0) return 0;
  const confirmed = quotes.filter((q) => q.status === 'confirmed').length;
  const rate = (confirmed / quotes.length) * 100;
  return Math.min(100, Math.max(0, rate));
}

/**
 * Calculate conversion trend: current conversion rate − previous conversion rate.
 */
export function calculateConversionTrend(
  currentQuotes: QuoteWithPackage[],
  previousQuotes: QuoteWithPackage[]
): number {
  const currentRate = calculateConversionRate(currentQuotes);
  const previousRate = calculateConversionRate(previousQuotes);
  return currentRate - previousRate;
}

/**
 * Calculate average response time in minutes between createdAt and updatedAt
 * for quotes NOT in "new" status. Returns null if no such quotes exist.
 */
export function calculateAverageResponseTime(quotes: QuoteWithPackage[]): number | null {
  const respondedQuotes = quotes.filter((q) => q.status !== 'new');

  if (respondedQuotes.length === 0) return null;

  let totalMinutes = 0;
  for (const quote of respondedQuotes) {
    const created = new Date(quote.createdAt).getTime();
    const updated = new Date(quote.updatedAt).getTime();
    const diffMs = updated - created;
    totalMinutes += diffMs / (1000 * 60);
  }

  return totalMinutes / respondedQuotes.length;
}

/**
 * Format minutes into "{hours}h {minutes}m" format.
 */
export function formatResponseTime(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const mins = Math.round(minutes % 60);
  return `${hours}h ${mins}m`;
}

/**
 * Group revenue by destination, returning all 3 destinations with revenue and percentage (summing to 100).
 */
export function groupRevenueByDestination(
  quotes: QuoteWithPackage[],
  defaultPricePerPerson: number
): DestinationRevenue[] {
  const destinations: Destination[] = ['himachal', 'uttarakhand', 'ladakh'];
  const revenueMap: Map<Destination, number> = new Map();

  for (const dest of destinations) {
    revenueMap.set(dest, 0);
  }

  for (const quote of quotes) {
    if (destinations.includes(quote.destination)) {
      const pricePerPerson = quote.packagePriceFrom ?? defaultPricePerPerson;
      const revenue = quote.groupSize * pricePerPerson;
      revenueMap.set(quote.destination, (revenueMap.get(quote.destination) ?? 0) + revenue);
    }
  }

  const totalRevenue = Array.from(revenueMap.values()).reduce((sum, r) => sum + r, 0);

  return destinations.map((dest) => {
    const revenue = revenueMap.get(dest) ?? 0;
    const percentage = totalRevenue > 0 ? (revenue / totalRevenue) * 100 : 0;
    return { destination: dest, revenue, percentage };
  });
}

/**
 * Return exactly `days` entries (one per day), most recent first, with day-of-week labels.
 */
export function getDailyQuoteCounts(quotes: QuoteWithPackage[], days: number): DailyQuoteCount[] {
  const dayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const result: DailyQuoteCount[] = [];

  const now = new Date();

  for (let i = 0; i < days; i++) {
    const date = new Date(now);
    date.setDate(date.getDate() - i);
    const dateStr = date.toISOString().split('T')[0];
    const dayLabel = dayLabels[date.getDay()];

    const count = quotes.filter((q) => {
      const quoteDate = q.createdAt.split('T')[0];
      return quoteDate === dateStr;
    }).length;

    result.push({ date: dateStr, dayLabel, count });
  }

  return result;
}

/**
 * Group quotes by utm_data.utm_source. Null/missing → "Direct / Unknown".
 */
export function groupByUTMSource(quotes: QuoteWithPackage[]): UTMGroup[] {
  const groups: Map<string, number> = new Map();

  for (const quote of quotes) {
    const source = quote.utmData?.utm_source || 'Direct / Unknown';
    groups.set(source, (groups.get(source) ?? 0) + 1);
  }

  return Array.from(groups.entries()).map(([source, count]) => ({ source, count }));
}

/**
 * True if destination is "ladakh" OR priority is "high".
 */
export function isPriorityQuote(quote: QuoteWithPackage): boolean {
  return quote.destination === 'ladakh' || quote.priority === 'high';
}

/**
 * True if status is "new" AND elapsed time > threshold.
 */
export function isSLABreached(
  quote: QuoteWithPackage,
  now: Date,
  thresholdHours: number
): boolean {
  if (quote.status !== 'new') return false;
  const createdAt = new Date(quote.createdAt).getTime();
  const elapsedMs = now.getTime() - createdAt;
  const elapsedHours = elapsedMs / (1000 * 60 * 60);
  return elapsedHours > thresholdHours;
}

/**
 * Return the next status in the sequence: new → contacted → quoted → confirmed.
 * Return null for confirmed or cancelled.
 */
export function getNextStatus(current: QuoteStatus): QuoteStatus | null {
  if (current === 'confirmed' || current === 'cancelled') return null;
  const idx = STATUS_SEQUENCE.indexOf(current);
  if (idx === -1 || idx >= STATUS_SEQUENCE.length - 1) return null;
  return STATUS_SEQUENCE[idx + 1];
}

/**
 * Return a human-readable relative time string.
 */
export function formatRelativeTime(timestamp: string, now: Date): string {
  const then = new Date(timestamp).getTime();
  const nowMs = now.getTime();
  const diffMs = nowMs - then;
  const diffMinutes = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffMinutes < 1) return 'just now';
  if (diffMinutes < 60) return `${diffMinutes} minutes ago`;
  if (diffHours < 24) return `${diffHours} hours ago`;
  if (diffDays === 1) return 'yesterday';
  return `${diffDays} days ago`;
}

/**
 * Filter activity events by type.
 * quotes: entity_type includes 'quote'
 * content: entity_type includes 'blog' or 'package'
 * all: no filter
 */
export function filterEventsByType(
  events: ActivityLogWithActor[],
  type: 'quotes' | 'content' | 'all'
): ActivityLogWithActor[] {
  if (type === 'all') return events;
  if (type === 'quotes') {
    return events.filter((e) => e.entityType.includes('quote'));
  }
  return events.filter(
    (e) => e.entityType.includes('blog') || e.entityType.includes('package')
  );
}

/**
 * Return the list of visible widget identifiers based on admin role.
 * Owner: all widgets. Employee: excludes revenue, conversion-rate, utm-breakdown, destination-revenue.
 */
export function getVisibleWidgets(role: AdminRole): string[] {
  if (role === 'owner') return [...ALL_WIDGETS];
  return ALL_WIDGETS.filter((w) => !EMPLOYEE_EXCLUDED_WIDGETS.includes(w));
}

/**
 * Return only consultations for today or tomorrow.
 */
export function filterConsultationsForUpcoming(
  consultations: ConsultationBooking[],
  now: Date
): ConsultationBooking[] {
  const todayStart = new Date(now);
  todayStart.setHours(0, 0, 0, 0);

  const dayAfterTomorrow = new Date(todayStart);
  dayAfterTomorrow.setDate(dayAfterTomorrow.getDate() + 2);

  return consultations.filter((c) => {
    const preferredTime = new Date(c.preferredTime);
    return preferredTime >= todayStart && preferredTime < dayAfterTomorrow;
  });
}
