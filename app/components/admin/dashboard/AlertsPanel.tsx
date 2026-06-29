import { AlertTriangle, Clock, Calendar } from 'lucide-react';

interface AlertsPanelProps {
  slaBreachedQuotes: Array<{
    id: string;
    fullName: string;
    destination: string;
    elapsedHours: number;
  }>;
  priorityQuotes: Array<{
    id: string;
    fullName: string;
    destination: string;
  }>;
  upcomingConsultations: Array<{
    id: string;
    fullName: string;
    preferredTime: string;
    status: string;
  }>;
}

function formatElapsed(hours: number): string {
  const h = Math.floor(hours);
  const m = Math.round((hours - h) * 60);
  return `${h}h ${m}m overdue`;
}

function formatConsultationTime(isoTime: string): string {
  const date = new Date(isoTime);
  return date.toLocaleString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

export function AlertsPanel({
  slaBreachedQuotes,
  priorityQuotes,
  upcomingConsultations,
}: AlertsPanelProps) {
  return (
    <div className="space-y-4">
      {/* SLA Breach Alerts */}
      {slaBreachedQuotes.length > 0 && (
        <div className="card p-5">
          <div className="flex items-center gap-2 mb-3">
            <div className="rounded-full bg-terra/10 p-1.5">
              <Clock size={16} className="text-terra" />
            </div>
            <h3 className="font-display text-base text-terra font-semibold">
              SLA Breach
            </h3>
          </div>
          <p className="text-sm font-mono text-terra font-bold mb-3">
            {slaBreachedQuotes.length}{' '}
            {slaBreachedQuotes.length === 1 ? 'quote needs' : 'quotes need'} response
          </p>
          <ul className="space-y-2">
            {slaBreachedQuotes.map((quote) => (
              <li
                key={quote.id}
                className="flex items-center justify-between rounded-card bg-terra/10 px-3 py-2"
              >
                <div>
                  <span className="text-sm font-semibold text-forest">
                    {quote.fullName}
                  </span>
                  <span className="mx-2 text-trail">·</span>
                  <span className="text-sm text-trail capitalize">
                    {quote.destination}
                  </span>
                </div>
                <span className="text-xs font-mono text-terra">
                  {formatElapsed(quote.elapsedHours)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* High Priority Alerts */}
      {priorityQuotes.length > 0 && (
        <div className="card p-5">
          <div className="flex items-center gap-2 mb-3">
            <div className="rounded-full bg-gold/10 p-1.5">
              <AlertTriangle size={16} className="text-gold" />
            </div>
            <h3 className="font-display text-base text-gold font-semibold">
              High Priority
            </h3>
          </div>
          <ul className="space-y-2">
            {priorityQuotes.map((quote) => (
              <li
                key={quote.id}
                className="flex items-center gap-2 rounded-card bg-gold/10 px-3 py-2"
              >
                <span className="text-sm font-semibold text-forest">
                  {quote.fullName}
                </span>
                <span className="text-trail">·</span>
                <span className="text-sm text-trail capitalize">
                  {quote.destination}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Upcoming Consultations */}
      <div className="card p-5">
        <div className="flex items-center gap-2 mb-3">
          <div className="rounded-full bg-teal/10 p-1.5">
            <Calendar size={16} className="text-teal" />
          </div>
          <h3 className="font-display text-base text-forest font-semibold">
            Upcoming Consultations
          </h3>
        </div>
        {upcomingConsultations.length === 0 ? (
          <p className="text-sm text-trail">No upcoming consultations</p>
        ) : (
          <ul className="space-y-2">
            {upcomingConsultations.map((consultation) => (
              <li
                key={consultation.id}
                className="flex items-center justify-between rounded-card bg-cream px-3 py-2"
              >
                <div>
                  <span className="text-sm font-semibold text-forest">
                    {consultation.fullName}
                  </span>
                  <span className="mx-2 text-trail">·</span>
                  <span className="text-xs font-mono text-trail">
                    {formatConsultationTime(consultation.preferredTime)}
                  </span>
                </div>
                <span className="text-xs font-mono capitalize text-teal">
                  {consultation.status}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
