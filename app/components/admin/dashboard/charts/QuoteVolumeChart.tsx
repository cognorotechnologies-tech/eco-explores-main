import type { DailyQuoteCount } from '@/lib/admin/dashboard-metrics';

interface QuoteVolumeChartProps {
  data: DailyQuoteCount[];
}

export default function QuoteVolumeChart({ data }: QuoteVolumeChartProps) {
  const maxCount = Math.max(...data.map((d) => d.count), 1);

  // Chart layout constants
  const viewBoxWidth = 280;
  const viewBoxHeight = 160;
  const chartTop = 20; // space for count labels above bars
  const chartBottom = 20; // space for day labels below bars
  const chartHeight = viewBoxHeight - chartTop - chartBottom;
  const barGap = 4;
  const totalGaps = (data.length - 1) * barGap;
  const barWidth = (viewBoxWidth - totalGaps) / data.length;

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
      <h3 className="mb-3 text-sm font-semibold text-gray-700">
        Quote Volume (7 days)
      </h3>
      <svg
        viewBox={`0 0 ${viewBoxWidth} ${viewBoxHeight}`}
        className="w-full h-auto"
        role="img"
        aria-label="Bar chart showing daily quote volume for the last 7 days"
      >
        {data.map((day, i) => {
          const x = i * (barWidth + barGap);
          const barHeight =
            day.count === 0
              ? 2
              : (day.count / maxCount) * chartHeight;
          const barY = chartTop + (chartHeight - barHeight);

          return (
            <g key={day.date}>
              {/* Count label above bar */}
              <text
                x={x + barWidth / 2}
                y={barY - 4}
                textAnchor="middle"
                className="text-[9px]"
                fill="#374151"
                fontSize="9"
              >
                {day.count}
              </text>

              {/* Bar */}
              <rect
                x={x}
                y={barY}
                width={barWidth}
                height={barHeight}
                fill="#3D9B84"
                rx={2}
              />

              {/* Day label below bar */}
              <text
                x={x + barWidth / 2}
                y={viewBoxHeight - 4}
                textAnchor="middle"
                className="text-[9px]"
                fill="#6B7280"
                fontSize="9"
              >
                {day.dayLabel}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
