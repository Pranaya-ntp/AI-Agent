import type { ActionRecord } from "./types";

type Period = "week" | "month";

interface ActivityTrendChartProps {
  actions: ActionRecord[];
  period?: Period;
  compact?: boolean;
}

function pointsFor(values: number[], width: number, height: number, max: number) {
  const left = 42;
  const right = 12;
  const top = 14;
  const bottom = 25;
  return values.map((value, index) => ({
    x: left + (index * (width - left - right)) / Math.max(1, values.length - 1),
    y: top + ((height - top - bottom) * (max - value)) / max,
    value,
  }));
}

function pointsPath(points: { x: number; y: number }[]) {
  return points
    .map((point, index) => `${index ? "L" : "M"} ${point.x} ${point.y}`)
    .join(" ");
}

export default function ActivityTrendChart({
  actions,
  period = "week",
  compact = false,
}: ActivityTrendChartProps) {
  const bucketCount = period === "week" ? 7 : 6;
  const periodDays = period === "week" ? 7 : 30;
  const today = new Date();
  const firstDay = new Date(
    Date.UTC(
      today.getUTCFullYear(),
      today.getUTCMonth(),
      today.getUTCDate() - periodDays + 1,
    ),
  );
  const bucketDays = period === "week" ? 1 : 5;

  const buckets = Array.from({ length: bucketCount }, (_, index) => {
    const start = new Date(firstDay);
    start.setUTCDate(firstDay.getUTCDate() + index * bucketDays);
    const end = new Date(start);
    end.setUTCDate(start.getUTCDate() + bucketDays - 1);
    const label =
      period === "week"
        ? new Intl.DateTimeFormat("en-US", {
            weekday: "short",
            timeZone: "UTC",
          }).format(start)
        : `${start.getUTCDate()}–${end.getUTCDate()}`;
    return { start, label, proposed: 0, rejected: 0, escalated: 0 };
  });

  for (const action of actions) {
    if (!action.createdAt) continue;
    const date = new Date(action.createdAt);
    if (!Number.isFinite(date.getTime())) continue;
    const calendarDays =
      Math.round(
        (Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) -
          Date.UTC(
            firstDay.getUTCFullYear(),
            firstDay.getUTCMonth(),
            firstDay.getUTCDate(),
          )) /
          86_400_000,
      );
    const bucketIndex = Math.floor(calendarDays / bucketDays);
    if (bucketIndex < 0 || bucketIndex >= buckets.length) continue;

    const bucket = buckets[bucketIndex];
    bucket.proposed += 1;
    if (action.decision === "REJECTED") bucket.rejected += 1;
    if (action.safetyDecision === "ESCALATE") bucket.escalated += 1;
  }

  const proposed = buckets.map((bucket) => bucket.proposed);
  const blocked = buckets.map((bucket) => bucket.rejected);
  const escalated = buckets.map((bucket) => bucket.escalated);
  const max = Math.max(1, ...proposed, ...blocked, ...escalated);
  const width = 620;
  const height = compact ? 190 : 250;
  const proposedPoints = pointsFor(proposed, width, height, max);
  const blockedPoints = pointsFor(blocked, width, height, max);
  const escalatedPoints = pointsFor(escalated, width, height, max);
  const baseline = height - 25;
  const areaPath = `${pointsPath(proposedPoints)} L ${
    proposedPoints.at(-1)?.x ?? width
  } ${baseline} L ${proposedPoints[0]?.x ?? 0} ${baseline} Z`;

  return (
    <div className={`trend-chart${compact ? " trend-chart-compact" : ""}`}>
      <div className="trend-chart-legend">
        <span><i className="legend-proposed" /> Actions evaluated</span>
        <span><i className="legend-blocked" /> Rejected</span>
        <span><i className="legend-escalated" /> Escalated</span>
      </div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={`Recorded action evaluations over the past ${period === "week" ? "seven days" : "thirty days"}`}
      >
        <defs>
          <linearGradient id={`volume-fill-${period}`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#9b7cba" stopOpacity=".17" />
            <stop offset="100%" stopColor="#9b7cba" stopOpacity=".015" />
          </linearGradient>
        </defs>
        {[0, 1, 2, 3].map((line) => {
          const y = 16 + (line * (height - 43)) / 3;
          return <line key={line} x1="42" x2="608" y1={y} y2={y} className="chart-grid-line" />;
        })}
        <path d={areaPath} fill={`url(#volume-fill-${period})`} />
        <path d={pointsPath(proposedPoints)} className="chart-line chart-line-proposed" />
        <path d={pointsPath(blockedPoints)} className="chart-line chart-line-blocked" />
        <path d={pointsPath(escalatedPoints)} className="chart-line chart-line-escalated" />
        {proposedPoints.map((point, index) => (
          <g key={`proposed-${buckets[index].label}`}>
            <circle cx={point.x} cy={point.y} r="4" className="chart-point chart-point-proposed">
              <title>{`${buckets[index].label}: ${point.value} evaluations`}</title>
            </circle>
            <text x={point.x} y={height - 5} textAnchor="middle" className="chart-axis-label">{buckets[index].label}</text>
          </g>
        ))}
        {blockedPoints.map((point, index) => (
          <circle key={`blocked-${buckets[index].label}`} cx={point.x} cy={point.y} r="3.1" className="chart-point chart-point-blocked">
            <title>{`${buckets[index].label}: ${point.value} rejected`}</title>
          </circle>
        ))}
        {escalatedPoints.map((point, index) => (
          <circle key={`escalated-${buckets[index].label}`} cx={point.x} cy={point.y} r="3.1" className="chart-point chart-point-escalated">
            <title>{`${buckets[index].label}: ${point.value} escalated`}</title>
          </circle>
        ))}
      </svg>
    </div>
  );
}
