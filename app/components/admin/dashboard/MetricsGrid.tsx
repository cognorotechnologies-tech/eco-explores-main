import { DollarSign, TrendingUp, Clock, Users } from 'lucide-react';
import type { AdminRole } from '@/lib/types';

interface MetricsGridProps {
  pipelineRevenue: number;
  conversionRate: number;
  conversionTrend: number; // positive = improvement
  avgResponseTime: number | null; // in minutes, null = no data
  subscriberCount: number;
  recentSubscriberCount: number;
  role: AdminRole;
}

function TrendIndicator({ value }: { value: number }) {
  if (value === 0) return null;
  const isPositive = value > 0;
  return (
    <span
      className={`inline-flex items-center gap-0.5 text-xs font-mono ${
        isPositive ? 'text-teal' : 'text-terra'
      }`}
    >
      {isPositive ? '↑' : '↓'}
      {Math.abs(value).toFixed(1)}%
    </span>
  );
}

function formatRevenue(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}

function formatResponseTime(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const mins = Math.round(minutes % 60);
  return `${hours}h ${mins}m`;
}

export function MetricsGrid({
  pipelineRevenue,
  conversionRate,
  conversionTrend,
  avgResponseTime,
  subscriberCount,
  recentSubscriberCount,
  role,
}: MetricsGridProps) {
  const isOwner = role === 'owner';
  const responseTimeExceedsSLA = avgResponseTime !== null && avgResponseTime > 240;

  return (
    <div
      className={`grid gap-5 grid-cols-1 md:grid-cols-2 ${
        isOwner ? 'lg:grid-cols-4' : 'lg:grid-cols-2'
      }`}
    >
      {/* Total Pipeline Revenue — owner only */}
      {isOwner && (
        <div className="card p-6">
          <div className="flex items-center justify-between">
            <DollarSign size={20} className="text-teal" />
          </div>
          <div className="mt-5 font-display text-4xl text-forest">
            {formatRevenue(pipelineRevenue)}
          </div>
          <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-trail">
            Total Pipeline Revenue
          </div>
        </div>
      )}

      {/* Conversion Rate — owner only */}
      {isOwner && (
        <div className="card p-6">
          <div className="flex items-center justify-between">
            <TrendingUp size={20} className="text-teal" />
            <TrendIndicator value={conversionTrend} />
          </div>
          <div className="mt-5 font-display text-4xl text-forest">
            {conversionRate.toFixed(1)}%
          </div>
          <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-trail">
            Conversion Rate
          </div>
        </div>
      )}

      {/* Average Response Time — visible to all */}
      <div className="card p-6">
        <div className="flex items-center justify-between">
          <Clock size={20} className={responseTimeExceedsSLA ? 'text-terra' : 'text-teal'} />
        </div>
        <div
          className={`mt-5 font-display text-4xl ${
            responseTimeExceedsSLA ? 'text-terra' : 'text-forest'
          }`}
        >
          {avgResponseTime !== null ? formatResponseTime(avgResponseTime) : '—'}
        </div>
        <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-trail">
          Avg Response Time
        </div>
      </div>

      {/* Newsletter Subscribers — visible to all */}
      <div className="card p-6">
        <div className="flex items-center justify-between">
          <Users size={20} className="text-teal" />
          {recentSubscriberCount > 0 && (
            <span className="rounded-full bg-teal/10 px-2 py-0.5 text-xs font-mono text-teal">
              +{recentSubscriberCount} this week
            </span>
          )}
        </div>
        <div className="mt-5 font-display text-4xl text-forest">
          {subscriberCount.toLocaleString('en-IN')}
        </div>
        <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-trail">
          Newsletter Subscribers
        </div>
      </div>
    </div>
  );
}
