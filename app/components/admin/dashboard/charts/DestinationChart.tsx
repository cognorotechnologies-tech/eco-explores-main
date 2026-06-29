import type { DestinationRevenue } from '@/lib/admin/dashboard-metrics';

interface DestinationChartProps {
  data: DestinationRevenue[];
}

const DESTINATION_COLORS: Record<string, string> = {
  himachal: 'bg-[#3D9B84]',
  uttarakhand: 'bg-[#D4A22E]',
  ladakh: 'bg-[#B85C30]',
};

const DESTINATION_LABELS: Record<string, string> = {
  himachal: 'Himachal',
  uttarakhand: 'Uttarakhand',
  ladakh: 'Ladakh',
};

export function DestinationChart({ data }: DestinationChartProps) {
  return (
    <div className="card p-6">
      <h3 className="font-display text-xl text-forest">Top Destinations</h3>
      <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.14em] text-trail">
        This month
      </p>

      <div className="mt-5 grid gap-4">
        {data.map((item) => (
          <div key={item.destination} className="flex items-center gap-3">
            <span className="w-24 shrink-0 text-sm text-trail">
              {DESTINATION_LABELS[item.destination] ?? item.destination}
            </span>
            <div className="relative h-6 flex-1 rounded bg-cream">
              <div
                className={`h-full rounded ${DESTINATION_COLORS[item.destination] ?? 'bg-teal'}`}
                style={{ width: `${Math.max(item.percentage, 0)}%` }}
              />
            </div>
            <span className="w-12 shrink-0 text-right text-sm font-medium text-forest">
              {item.percentage.toFixed(0)}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
