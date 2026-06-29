import type { UTMGroup } from '@/lib/admin/dashboard-metrics';

interface UTMBreakdownProps {
  data: UTMGroup[];
}

export function UTMBreakdown({ data }: UTMBreakdownProps) {
  if (data.length === 0) {
    return (
      <div className="card p-6">
        <h3 className="font-display text-lg text-forest">Traffic Sources</h3>
        <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.14em] text-trail">
          Last 30 days
        </p>
        <p className="mt-4 text-sm text-trail">No traffic data available</p>
      </div>
    );
  }

  const sorted = [...data].sort((a, b) => b.count - a.count);
  const maxCount = sorted[0]?.count ?? 1;

  return (
    <div className="card p-6">
      <h3 className="font-display text-lg text-forest">Traffic Sources</h3>
      <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.14em] text-trail">
        Last 30 days
      </p>
      <div className="mt-4 max-h-[200px] overflow-y-auto">
        <ul className="grid gap-2">
          {sorted.map((group) => {
            const isUnknown = group.source === 'Direct / Unknown';
            const barWidth = (group.count / maxCount) * 100;

            return (
              <li key={group.source} className="flex items-center gap-3">
                <span
                  className={`w-28 shrink-0 truncate text-sm ${
                    isUnknown ? 'text-trail/60 italic' : 'text-deep'
                  }`}
                  title={group.source}
                >
                  {capitalize(group.source)}
                </span>
                <span className="w-10 shrink-0 text-right font-mono text-sm text-forest">
                  {group.count}
                </span>
                <div className="relative h-1.5 flex-1 rounded-full bg-forest/10">
                  <div
                    className="absolute inset-y-0 left-0 rounded-full bg-teal"
                    style={{ width: `${barWidth}%` }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

function capitalize(str: string): string {
  if (!str) return str;
  return str.charAt(0).toUpperCase() + str.slice(1);
}
