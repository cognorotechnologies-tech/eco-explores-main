import { createClient } from '@/lib/supabase/server';
import type { Destination, QuoteStatus } from '@/lib/types';

// --- Interfaces ---

export interface QuoteWithPackage {
  id: string;
  fullName: string;
  phone: string;
  destination: Destination;
  packageId: string | null;
  groupSize: number;
  status: QuoteStatus;
  priority: 'normal' | 'high';
  createdAt: string;
  updatedAt: string;
  utmData: Record<string, string> | null;
  packagePriceFrom: number | null;
}

export interface TourPackageMinimal {
  id: string;
  name: string;
  priceFrom: number;
}

export interface ConsultationBooking {
  id: string;
  fullName: string;
  phone: string;
  preferredTime: string;
  status: string;
}

export interface ActivityLogWithActor {
  id: string;
  actorId: string;
  actorName: string;
  entityType: string;
  entityId: string;
  action: string;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface DashboardData {
  quotes: QuoteWithPackage[];
  previousPeriodQuotes: QuoteWithPackage[];
  consultations: ConsultationBooking[];
  activityLogs: ActivityLogWithActor[];
  subscriberCount: number;
  recentSubscriberCount: number;
  packages: TourPackageMinimal[];
  activityCount: number;
}

// --- Helpers ---

function daysAgo(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date.toISOString();
}

function todayStart(): string {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  return date.toISOString();
}

function dayAfterTomorrowStart(): string {
  const date = new Date();
  date.setDate(date.getDate() + 2);
  date.setHours(0, 0, 0, 0);
  return date.toISOString();
}

// --- Data Mapping ---

function mapQuoteRow(row: Record<string, unknown>): QuoteWithPackage {
  const tourPackages = row.tour_packages as { price_from: number } | null;
  return {
    id: row.id as string,
    fullName: row.full_name as string,
    phone: row.phone as string,
    destination: row.destination as Destination,
    packageId: (row.package_id as string) ?? null,
    groupSize: row.group_size as number,
    status: row.status as QuoteStatus,
    priority: (row.priority as 'normal' | 'high') ?? 'normal',
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
    utmData: (row.utm_data as Record<string, string>) ?? null,
    packagePriceFrom: tourPackages?.price_from ?? null,
  };
}

function mapPreviousPeriodQuoteRow(row: Record<string, unknown>): QuoteWithPackage {
  return {
    id: row.id as string,
    fullName: '',
    phone: '',
    destination: 'general',
    packageId: null,
    groupSize: 0,
    status: row.status as QuoteStatus,
    priority: 'normal',
    createdAt: row.created_at as string,
    updatedAt: '',
    utmData: null,
    packagePriceFrom: null,
  };
}

function mapConsultationRow(row: Record<string, unknown>): ConsultationBooking {
  return {
    id: row.id as string,
    fullName: row.full_name as string,
    phone: row.phone as string,
    preferredTime: row.preferred_time as string,
    status: row.status as string,
  };
}

function mapActivityLogRow(row: Record<string, unknown>): ActivityLogWithActor {
  const adminUser = row.admin_users as { name: string } | null;
  return {
    id: row.id as string,
    actorId: row.actor_id as string,
    actorName: adminUser?.name ?? 'System',
    entityType: row.entity_type as string,
    entityId: row.entity_id as string,
    action: row.action as string,
    metadata: (row.metadata as Record<string, unknown>) ?? {},
    createdAt: row.created_at as string,
  };
}

function mapPackageRow(row: Record<string, unknown>): TourPackageMinimal {
  return {
    id: row.id as string,
    name: row.name as string,
    priceFrom: row.price_from as number,
  };
}

// --- Main Data Fetching ---

export async function fetchDashboardData(): Promise<DashboardData> {
  const supabase = await createClient();

  const thirtyDaysAgo = daysAgo(30);
  const sixtyDaysAgo = daysAgo(60);
  const today = todayStart();
  const dayAfterTomorrow = dayAfterTomorrowStart();
  const sevenDaysAgo = daysAgo(7);

  const results = await Promise.allSettled([
    // Q1: Quotes for current period (last 30 days) with package price join
    supabase
      .from('quote_requests')
      .select('*, tour_packages!left(price_from)')
      .gte('created_at', thirtyDaysAgo),

    // Q2: Quotes for previous period (30-60 days ago) for trend comparison
    supabase
      .from('quote_requests')
      .select('id, status, created_at')
      .gte('created_at', sixtyDaysAgo)
      .lt('created_at', thirtyDaysAgo),

    // Q3: Upcoming consultations (today and tomorrow)
    supabase
      .from('consultation_bookings')
      .select('id, full_name, phone, preferred_time, status')
      .gte('preferred_time', today)
      .lt('preferred_time', dayAfterTomorrow)
      .order('preferred_time'),

    // Q4: Recent activity logs with actor names (last 20)
    supabase
      .from('activity_logs')
      .select('*, admin_users!left(name)')
      .order('created_at', { ascending: false })
      .limit(20),

    // Q5: Newsletter subscriber total count
    supabase
      .from('newsletter_subscribers')
      .select('*', { count: 'exact', head: true }),

    // Q6: Newsletter subscribers added in last 7 days
    supabase
      .from('newsletter_subscribers')
      .select('*', { count: 'exact', head: true })
      .gte('subscribed_at', sevenDaysAgo),

    // Q7: All active tour packages (for price lookup)
    supabase
      .from('tour_packages')
      .select('id, name, price_from')
      .eq('is_active', true),

    // Q8: Total activity log count (for pagination)
    supabase
      .from('activity_logs')
      .select('*', { count: 'exact', head: true }),
  ]);

  // Extract results with graceful per-query failure handling
  const quotes = extractResult(results[0], (res) =>
    (res.data ?? []).map(mapQuoteRow)
  ) ?? [];

  const previousPeriodQuotes = extractResult(results[1], (res) =>
    (res.data ?? []).map(mapPreviousPeriodQuoteRow)
  ) ?? [];

  const consultations = extractResult(results[2], (res) =>
    (res.data ?? []).map(mapConsultationRow)
  ) ?? [];

  const activityLogs = extractResult(results[3], (res) =>
    (res.data ?? []).map(mapActivityLogRow)
  ) ?? [];

  const subscriberCount = extractResult(results[4], (res) =>
    res.count ?? 0
  ) ?? 0;

  const recentSubscriberCount = extractResult(results[5], (res) =>
    res.count ?? 0
  ) ?? 0;

  const packages = extractResult(results[6], (res) =>
    (res.data ?? []).map(mapPackageRow)
  ) ?? [];

  const activityCount = extractResult(results[7], (res) =>
    res.count ?? 0
  ) ?? 0;

  return {
    quotes,
    previousPeriodQuotes,
    consultations,
    activityLogs,
    subscriberCount,
    recentSubscriberCount,
    packages,
    activityCount,
  };
}

/**
 * Extracts a value from a Promise.allSettled result.
 * Returns null if the promise was rejected or the Supabase query returned an error.
 */
function extractResult<T, R>(
  result: PromiseSettledResult<T>,
  transform: (value: T) => R
): R | null {
  if (result.status === 'rejected') {
    console.error('[Dashboard] Query failed:', result.reason);
    return null;
  }

  const value = result.value as { error?: unknown };
  if (value.error) {
    console.error('[Dashboard] Query error:', value.error);
    return null;
  }

  try {
    return transform(result.value);
  } catch (err) {
    console.error('[Dashboard] Transform error:', err);
    return null;
  }
}
