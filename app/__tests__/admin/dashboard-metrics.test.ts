import { describe, it, expect } from 'vitest';
import {
  groupByPipelineStatus,
  calculateConversionRate,
  calculateConversionTrend,
  calculateAverageResponseTime,
  formatResponseTime,
  groupRevenueByDestination,
  getDailyQuoteCounts,
  groupByUTMSource,
  isPriorityQuote,
  isSLABreached,
  getNextStatus,
  formatRelativeTime,
  filterEventsByType,
  getVisibleWidgets,
  filterConsultationsForUpcoming,
  DEFAULT_PRICE_PER_PERSON,
} from '@/lib/admin/dashboard-metrics';
import type { QuoteWithPackage, ConsultationBooking, ActivityLogWithActor } from '@/lib/admin/dashboard-data';

function makeQuote(overrides: Partial<QuoteWithPackage> = {}): QuoteWithPackage {
  return {
    id: '1',
    fullName: 'Test User',
    phone: '9876543210',
    destination: 'himachal',
    packageId: null,
    groupSize: 4,
    status: 'new',
    priority: 'normal',
    createdAt: '2025-01-15T10:00:00Z',
    updatedAt: '2025-01-15T12:00:00Z',
    utmData: null,
    packagePriceFrom: null,
    ...overrides,
  };
}

describe('dashboard-metrics', () => {
  describe('groupByPipelineStatus', () => {
    it('returns all 5 statuses with correct counts and revenue', () => {
      const quotes = [
        makeQuote({ status: 'new', groupSize: 2, packagePriceFrom: 3000 }),
        makeQuote({ status: 'new', groupSize: 3, packagePriceFrom: null }),
        makeQuote({ status: 'confirmed', groupSize: 5, packagePriceFrom: 4000 }),
      ];
      const result = groupByPipelineStatus(quotes, DEFAULT_PRICE_PER_PERSON);
      expect(result).toHaveLength(5);
      const newGroup = result.find((g) => g.status === 'new')!;
      expect(newGroup.count).toBe(2);
      expect(newGroup.estimatedRevenue).toBe(2 * 3000 + 3 * DEFAULT_PRICE_PER_PERSON);
      const confirmedGroup = result.find((g) => g.status === 'confirmed')!;
      expect(confirmedGroup.count).toBe(1);
      expect(confirmedGroup.estimatedRevenue).toBe(5 * 4000);
    });

    it('returns zero counts for empty input', () => {
      const result = groupByPipelineStatus([], DEFAULT_PRICE_PER_PERSON);
      expect(result.every((g) => g.count === 0 && g.estimatedRevenue === 0)).toBe(true);
    });
  });

  describe('calculateConversionRate', () => {
    it('returns 0 for empty array', () => {
      expect(calculateConversionRate([])).toBe(0);
    });

    it('calculates correct percentage', () => {
      const quotes = [
        makeQuote({ status: 'confirmed' }),
        makeQuote({ status: 'new' }),
        makeQuote({ status: 'contacted' }),
        makeQuote({ status: 'confirmed' }),
      ];
      expect(calculateConversionRate(quotes)).toBe(50);
    });
  });

  describe('calculateConversionTrend', () => {
    it('returns difference between current and previous rates', () => {
      const current = [makeQuote({ status: 'confirmed' }), makeQuote({ status: 'new' })];
      const previous = [makeQuote({ status: 'new' }), makeQuote({ status: 'new' })];
      expect(calculateConversionTrend(current, previous)).toBe(50);
    });
  });

  describe('calculateAverageResponseTime', () => {
    it('returns null when all quotes are new', () => {
      const quotes = [makeQuote({ status: 'new' })];
      expect(calculateAverageResponseTime(quotes)).toBeNull();
    });

    it('calculates average minutes for non-new quotes', () => {
      const quotes = [
        makeQuote({
          status: 'contacted',
          createdAt: '2025-01-15T10:00:00Z',
          updatedAt: '2025-01-15T12:00:00Z',
        }),
      ];
      expect(calculateAverageResponseTime(quotes)).toBe(120);
    });
  });

  describe('formatResponseTime', () => {
    it('formats minutes into hours and minutes', () => {
      expect(formatResponseTime(150)).toBe('2h 30m');
      expect(formatResponseTime(45)).toBe('0h 45m');
      expect(formatResponseTime(0)).toBe('0h 0m');
    });
  });

  describe('groupRevenueByDestination', () => {
    it('returns all 3 destinations with correct percentages', () => {
      const quotes = [
        makeQuote({ destination: 'himachal', groupSize: 2, packagePriceFrom: 5000 }),
        makeQuote({ destination: 'ladakh', groupSize: 2, packagePriceFrom: 5000 }),
      ];
      const result = groupRevenueByDestination(quotes, DEFAULT_PRICE_PER_PERSON);
      expect(result).toHaveLength(3);
      expect(result.map((r) => r.destination)).toEqual(['himachal', 'uttarakhand', 'ladakh']);
      const total = result.reduce((sum, r) => sum + r.percentage, 0);
      expect(total).toBeCloseTo(100);
    });

    it('returns zero percentages for empty input', () => {
      const result = groupRevenueByDestination([], DEFAULT_PRICE_PER_PERSON);
      expect(result.every((r) => r.revenue === 0 && r.percentage === 0)).toBe(true);
    });
  });

  describe('getDailyQuoteCounts', () => {
    it('returns exactly the requested number of days', () => {
      const result = getDailyQuoteCounts([], 7);
      expect(result).toHaveLength(7);
      expect(result.every((d) => d.count === 0)).toBe(true);
    });
  });

  describe('groupByUTMSource', () => {
    it('groups null utm_data under Direct / Unknown', () => {
      const quotes = [
        makeQuote({ utmData: null }),
        makeQuote({ utmData: { utm_source: 'google' } }),
      ];
      const result = groupByUTMSource(quotes);
      expect(result.find((g) => g.source === 'Direct / Unknown')?.count).toBe(1);
      expect(result.find((g) => g.source === 'google')?.count).toBe(1);
    });
  });

  describe('isPriorityQuote', () => {
    it('returns true for ladakh destination', () => {
      expect(isPriorityQuote(makeQuote({ destination: 'ladakh' }))).toBe(true);
    });

    it('returns true for high priority', () => {
      expect(isPriorityQuote(makeQuote({ priority: 'high' }))).toBe(true);
    });

    it('returns false for normal non-ladakh quote', () => {
      expect(isPriorityQuote(makeQuote({ destination: 'himachal', priority: 'normal' }))).toBe(false);
    });
  });

  describe('isSLABreached', () => {
    it('returns true when new quote exceeds threshold', () => {
      const quote = makeQuote({ status: 'new', createdAt: '2025-01-15T06:00:00Z' });
      const now = new Date('2025-01-15T12:00:00Z');
      expect(isSLABreached(quote, now, 4)).toBe(true);
    });

    it('returns false for non-new quotes', () => {
      const quote = makeQuote({ status: 'contacted', createdAt: '2025-01-15T06:00:00Z' });
      const now = new Date('2025-01-15T12:00:00Z');
      expect(isSLABreached(quote, now, 4)).toBe(false);
    });
  });

  describe('getNextStatus', () => {
    it('follows the correct sequence', () => {
      expect(getNextStatus('new')).toBe('contacted');
      expect(getNextStatus('contacted')).toBe('quoted');
      expect(getNextStatus('quoted')).toBe('confirmed');
      expect(getNextStatus('confirmed')).toBeNull();
      expect(getNextStatus('cancelled')).toBeNull();
    });
  });

  describe('formatRelativeTime', () => {
    it('returns just now for recent timestamps', () => {
      const now = new Date('2025-01-15T12:00:00Z');
      expect(formatRelativeTime('2025-01-15T12:00:00Z', now)).toBe('just now');
    });

    it('returns minutes ago', () => {
      const now = new Date('2025-01-15T12:30:00Z');
      expect(formatRelativeTime('2025-01-15T12:00:00Z', now)).toBe('30 minutes ago');
    });

    it('returns hours ago', () => {
      const now = new Date('2025-01-15T15:00:00Z');
      expect(formatRelativeTime('2025-01-15T12:00:00Z', now)).toBe('3 hours ago');
    });

    it('returns yesterday', () => {
      const now = new Date('2025-01-16T12:00:00Z');
      expect(formatRelativeTime('2025-01-15T12:00:00Z', now)).toBe('yesterday');
    });

    it('returns days ago', () => {
      const now = new Date('2025-01-20T12:00:00Z');
      expect(formatRelativeTime('2025-01-15T12:00:00Z', now)).toBe('5 days ago');
    });
  });

  describe('filterEventsByType', () => {
    const events: ActivityLogWithActor[] = [
      { id: '1', actorId: 'a', actorName: 'Admin', entityType: 'quote', entityId: 'q1', action: 'created', metadata: {}, createdAt: '2025-01-15T10:00:00Z' },
      { id: '2', actorId: 'a', actorName: 'Admin', entityType: 'blog', entityId: 'b1', action: 'published', metadata: {}, createdAt: '2025-01-15T11:00:00Z' },
      { id: '3', actorId: 'a', actorName: 'Admin', entityType: 'package', entityId: 'p1', action: 'updated', metadata: {}, createdAt: '2025-01-15T12:00:00Z' },
    ];

    it('returns all events for "all" filter', () => {
      expect(filterEventsByType(events, 'all')).toHaveLength(3);
    });

    it('returns only quote events for "quotes" filter', () => {
      expect(filterEventsByType(events, 'quotes')).toHaveLength(1);
    });

    it('returns blog and package events for "content" filter', () => {
      expect(filterEventsByType(events, 'content')).toHaveLength(2);
    });
  });

  describe('getVisibleWidgets', () => {
    it('returns all widgets for owner', () => {
      const widgets = getVisibleWidgets('owner');
      expect(widgets).toContain('revenue');
      expect(widgets).toContain('conversion-rate');
      expect(widgets).toContain('utm-breakdown');
      expect(widgets).toContain('destination-revenue');
    });

    it('excludes sensitive widgets for employee', () => {
      const widgets = getVisibleWidgets('employee');
      expect(widgets).not.toContain('revenue');
      expect(widgets).not.toContain('conversion-rate');
      expect(widgets).not.toContain('utm-breakdown');
      expect(widgets).not.toContain('destination-revenue');
      expect(widgets).toContain('pipeline-counts');
      expect(widgets).toContain('sla-alerts');
      expect(widgets).toContain('activity');
    });
  });

  describe('filterConsultationsForUpcoming', () => {
    it('returns only today and tomorrow consultations', () => {
      const now = new Date('2025-01-15T10:00:00Z');
      const consultations: ConsultationBooking[] = [
        { id: '1', fullName: 'A', phone: '123', preferredTime: '2025-01-15T14:00:00Z', status: 'pending' },
        { id: '2', fullName: 'B', phone: '456', preferredTime: '2025-01-16T10:00:00Z', status: 'pending' },
        { id: '3', fullName: 'C', phone: '789', preferredTime: '2025-01-17T10:00:00Z', status: 'pending' },
        { id: '4', fullName: 'D', phone: '012', preferredTime: '2025-01-14T10:00:00Z', status: 'pending' },
      ];
      const result = filterConsultationsForUpcoming(consultations, now);
      expect(result).toHaveLength(2);
      expect(result.map((c) => c.id)).toEqual(['1', '2']);
    });
  });
});
