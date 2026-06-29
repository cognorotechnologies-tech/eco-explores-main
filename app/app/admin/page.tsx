import { fetchDashboardData } from '@/lib/admin/dashboard-data';
import { getCurrentAdminUser } from '@/lib/auth/get-current-user';
import {
  groupByPipelineStatus,
  calculateConversionRate,
  calculateConversionTrend,
  calculateAverageResponseTime,
  groupRevenueByDestination,
  getDailyQuoteCounts,
  groupByUTMSource,
  getVisibleWidgets,
  isSLABreached,
  isPriorityQuote,
  filterConsultationsForUpcoming,
  DEFAULT_PRICE_PER_PERSON,
} from '@/lib/admin/dashboard-metrics';
import { MetricsGrid } from '@/components/admin/dashboard/MetricsGrid';
import { AlertsPanel } from '@/components/admin/dashboard/AlertsPanel';
import { QuickActionsPanel } from '@/components/admin/dashboard/QuickActionsPanel';
import { PipelineWidget } from '@/components/admin/dashboard/PipelineWidget';
import { ActivityTimeline } from '@/components/admin/dashboard/ActivityTimeline';
import QuoteVolumeChart from '@/components/admin/dashboard/charts/QuoteVolumeChart';
import { DestinationChart } from '@/components/admin/dashboard/charts/DestinationChart';
import { UTMBreakdown } from '@/components/admin/dashboard/charts/UTMBreakdown';
import { RealtimeNotificationBadge } from '@/components/admin/RealtimeNotificationBadge';

export default async function AdminDashboard() {
  const [dashboardData, adminUser] = await Promise.all([
    fetchDashboardData(),
    getCurrentAdminUser(),
  ]);

  const role = adminUser?.role ?? 'employee';
  const visibleWidgets = getVisibleWidgets(role);
  const now = new Date();

  // Compute metrics
  const pipelineGroups = groupByPipelineStatus(dashboardData.quotes, DEFAULT_PRICE_PER_PERSON);
  const totalPipelineRevenue = pipelineGroups.reduce((sum, g) => sum + g.estimatedRevenue, 0);
  const conversionRate = calculateConversionRate(dashboardData.quotes);
  const conversionTrend = calculateConversionTrend(
    dashboardData.quotes,
    dashboardData.previousPeriodQuotes
  );
  const avgResponseTime = calculateAverageResponseTime(dashboardData.quotes);
  const destinationRevenue = groupRevenueByDestination(dashboardData.quotes, DEFAULT_PRICE_PER_PERSON);
  const dailyQuoteCounts = getDailyQuoteCounts(dashboardData.quotes, 7);
  const utmGroups = groupByUTMSource(dashboardData.quotes);

  // SLA & priority alerts
  const newQuotes = dashboardData.quotes.filter((q) => q.status === 'new');
  const slaBreachedQuotes = newQuotes
    .filter((q) => isSLABreached(q, now, 4))
    .map((q) => {
      const elapsedMs = now.getTime() - new Date(q.createdAt).getTime();
      const elapsedHours = elapsedMs / (1000 * 60 * 60);
      return {
        id: q.id,
        fullName: q.fullName,
        destination: q.destination,
        elapsedHours,
      };
    });

  const priorityQuotes = newQuotes
    .filter((q) => isPriorityQuote(q) && !isSLABreached(q, now, 4))
    .map((q) => ({
      id: q.id,
      fullName: q.fullName,
      destination: q.destination,
    }));

  // Upcoming consultations
  const upcomingConsultations = filterConsultationsForUpcoming(dashboardData.consultations, now);

  // Quick actions: latest "new" quote
  const latestNewQuote = newQuotes.length > 0
    ? { fullName: newQuotes[0].fullName, phone: newQuotes[0].phone }
    : null;

  return (
    <div>
      <RealtimeNotificationBadge />

      {/* Header */}
      <span className="eyebrow">Owner dashboard</span>
      <h1 className="mt-2 font-display text-display-sm text-forest">
        EcoExplores command centre
      </h1>

      {/* Metrics Grid */}
      <div className="mt-8">
        <MetricsGrid
          pipelineRevenue={totalPipelineRevenue}
          conversionRate={conversionRate}
          conversionTrend={conversionTrend}
          avgResponseTime={avgResponseTime}
          subscriberCount={dashboardData.subscriberCount}
          recentSubscriberCount={dashboardData.recentSubscriberCount}
          role={role}
        />
      </div>

      {/* Alerts + Quick Actions row */}
      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        {visibleWidgets.includes('sla-alerts') && (
          <AlertsPanel
            slaBreachedQuotes={slaBreachedQuotes}
            priorityQuotes={priorityQuotes}
            upcomingConsultations={upcomingConsultations}
          />
        )}
        {visibleWidgets.includes('quick-actions') && (
          <QuickActionsPanel latestNewQuote={latestNewQuote} />
        )}
      </div>

      {/* Pipeline Widget (full width) */}
      {visibleWidgets.includes('pipeline-counts') && (
        <div className="mt-8">
          <PipelineWidget
            groups={pipelineGroups}
            quotes={dashboardData.quotes}
            showRevenue={visibleWidgets.includes('revenue')}
          />
        </div>
      )}

      {/* Charts + Activity Timeline row */}
      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_380px]">
        {/* Charts column */}
        <div className="grid gap-6">
          {visibleWidgets.includes('quote-volume-chart') && (
            <QuoteVolumeChart data={dailyQuoteCounts} />
          )}
          {visibleWidgets.includes('destination-revenue') && (
            <DestinationChart data={destinationRevenue} />
          )}
          {visibleWidgets.includes('utm-breakdown') && (
            <UTMBreakdown data={utmGroups} />
          )}
        </div>

        {/* Activity Timeline */}
        {visibleWidgets.includes('activity') && (
          <ActivityTimeline
            initialEvents={dashboardData.activityLogs}
            totalCount={dashboardData.activityCount}
          />
        )}
      </div>
    </div>
  );
}
