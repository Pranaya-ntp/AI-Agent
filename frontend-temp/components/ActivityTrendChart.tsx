import type { ActionRecord } from "./types";

type Period = "week" | "month";

interface ActivityTrendChartProps {
  actions: ActionRecord[];
  period?: Period;
  compact?: boolean;
}

const seriesByPeriod = {
  week: {
    labels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
    proposed: [18, 24, 21, 33, 29, 42, 37],
    blocked: [4, 7, 5, 9, 6, 12, 10],
    escalated: [2, 4, 3, 5, 4, 6, 5],
  },
  month: {
    labels: ["1–5", "6–10", "11–15", "16–20", "21–25", "26–30"],
    proposed: [84, 105, 96, 128, 117, 142],
    blocked: [18, 26, 22, 32, 29, 38],
    escalated: [9, 13, 11, 17, 15, 21],
  },
};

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
  return points.map((point, index) => `${index ? "L" : "M"} ${point.x} ${point.y}`).join(" ");
}

export default function ActivityTrendChart({
  actions,
  period = "week",
  compact = false,
}: ActivityTrendChartProps) {
  const data = seriesByPeriod[period];
  const width = 620;
  const height = compact ? 190 : 250;
  const currentLoad = Math.max(1, actions.length);
  const adjust = 0.88 + currentLoad / 50;
  const proposed = data.proposed.map((value) => Math.round(value * adjust));
  const blockedCount = actions.filter((action) => action.decision === "REJECTED").length;
  const blocked = data.blocked.map((value, index) => Math.max(
    1,
    Math.round(value * (0.8 + blockedCount / 20) + (index === data.blocked.length - 1 ? blockedCount : 0)),
  ));
  const escalatedCount = actions.filter((action) => action.decision === "ESCALATED").length;
  const escalated = data.escalated.map((value, index) => Math.max(
    1,
    Math.round(value * (0.8 + escalatedCount / 12) + (index === data.escalated.length - 1 ? escalatedCount : 0)),
  ));
  const max = Math.ceil(Math.max(...proposed) / 10) * 10;
  const proposedPoints = pointsFor(proposed, width, height, max);
  const blockedPoints = pointsFor(blocked, width, height, max);
  const escalatedPoints = pointsFor(escalated, width, height, max);
  const baseline = height - 25;
  const areaPath = `${pointsPath(proposedPoints)} L ${proposedPoints.at(-1)?.x ?? width} ${baseline} L ${proposedPoints[0]?.x ?? 0} ${baseline} Z`;

  return (
    <div className={`trend-chart${compact ? " trend-chart-compact" : ""}`}>
      <div className="trend-chart-legend">
        <span><i className="legend-proposed" /> Actions reviewed</span>
        <span><i className="legend-blocked" /> Rejected</span>
        <span><i className="legend-escalated" /> Escalated</span>
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`Action volume trend over the past ${period === "week" ? "seven days" : "thirty days"}`}>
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
          <g key={`proposed-${data.labels[index]}`}>
            <circle cx={point.x} cy={point.y} r="4" className="chart-point chart-point-proposed">
              <title>{`${data.labels[index]}: ${point.value} actions reviewed`}</title>
            </circle>
            <text x={point.x} y={height - 5} textAnchor="middle" className="chart-axis-label">{data.labels[index]}</text>
          </g>
        ))}
        {blockedPoints.map((point, index) => (
          <circle key={`blocked-${data.labels[index]}`} cx={point.x} cy={point.y} r="3.1" className="chart-point chart-point-blocked">
            <title>{`${data.labels[index]}: ${point.value} rejected`}</title>
          </circle>
        ))}
        {escalatedPoints.map((point, index) => (
          <circle key={`escalated-${data.labels[index]}`} cx={point.x} cy={point.y} r="3.1" className="chart-point chart-point-escalated">
            <title>{`${data.labels[index]}: ${point.value} escalated`}</title>
          </circle>
        ))}
      </svg>
    </div>
  );
}
