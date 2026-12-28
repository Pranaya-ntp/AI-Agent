import type { ActionRecord } from "./types";
import { Icon } from "./Icon";

interface AnalyticsPanelProps {
  actions: ActionRecord[];
}

export default function AnalyticsPanel({ actions }: AnalyticsPanelProps) {
  const total = actions.length || 1;
  const approved = actions.filter((action) => action.decision === "APPROVED").length;
  const rejected = actions.filter((action) => action.decision === "REJECTED").length;
  const pending = actions.filter((action) => action.decision === "PENDING").length;
  const levels = [
    { label: "Low", count: actions.filter((action) => action.riskLevel === "LOW").length, className: "chart-low" },
    { label: "Medium", count: actions.filter((action) => action.riskLevel === "MEDIUM").length, className: "chart-medium" },
    { label: "High", count: actions.filter((action) => action.riskLevel === "HIGH").length, className: "chart-high" },
    { label: "Critical", count: actions.filter((action) => action.riskLevel === "CRITICAL").length, className: "chart-critical" },
  ];
  const types = [
    { label: "Send email", count: actions.filter((action) => action.actionType === "Send Email").length, icon: "mail" as const, color: "type-email" },
    { label: "Delete record", count: actions.filter((action) => action.actionType === "Delete Record").length, icon: "trash" as const, color: "type-delete" },
    { label: "Transfer money", count: actions.filter((action) => action.actionType === "Transfer Money").length, icon: "wallet" as const, color: "type-transfer" },
  ];

  return (
    <div className="analytics-grid">
      <article className="analytics-card distribution-card">
        <div className="analytics-card-heading"><div><h3>Action distribution</h3><span>By action category</span></div><span className="chart-menu" aria-hidden="true"><Icon name="more" /></span></div>
        <div className="distribution-layout">
          <div className="donut-chart" style={{ "--email-share": `${(types[0].count / total) * 100}%`, "--delete-share": `${((types[0].count + types[1].count) / total) * 100}%` } as React.CSSProperties}>
            <div className="donut-center"><strong>{actions.length}</strong><span>actions</span></div>
          </div>
          <div className="chart-legend">
            {types.map((type) => <div className="legend-row" key={type.label}><span className={`legend-dot ${type.color}`} /><span>{type.label}</span><strong>{type.count}</strong></div>)}
          </div>
        </div>
      </article>

      <article className="analytics-card outcomes-card">
        <div className="analytics-card-heading"><div><h3>Review outcomes</h3><span>Current decisions</span></div><span className="outcome-icon"><Icon name="activity" size={17} /></span></div>
        <div className="outcome-total"><strong>{approved + rejected + pending}</strong><span> tracked actions</span></div>
        <div className="outcome-bar">
          <span className="outcome-approved" style={{ width: `${(approved / total) * 100}%` }} />
          <span className="outcome-rejected" style={{ width: `${(rejected / total) * 100}%` }} />
          <span className="outcome-pending" style={{ width: `${(pending / total) * 100}%` }} />
        </div>
        <div className="outcome-legend">
          <div><span className="legend-dot type-success" /><span>Approved</span><strong>{approved}</strong></div>
          <div><span className="legend-dot type-danger" /><span>Rejected</span><strong>{rejected}</strong></div>
          <div><span className="legend-dot type-pending" /><span>Pending</span><strong>{pending}</strong></div>
        </div>
        <div className="outcome-footnote"><Icon name="shield" size={14} /> Decisions require human review</div>
      </article>

      <article className="analytics-card risk-distribution-card">
        <div className="analytics-card-heading"><div><h3>Risk distribution</h3><span>Actions by severity</span></div><span className="risk-distribution-icon"><Icon name="shield" size={17} /></span></div>
        <div className="risk-bars">
          {levels.map((level) => <div className="risk-bar-row" key={level.label}><span>{level.label}</span><div className="risk-bar-track"><span className={level.className} style={{ width: `${Math.max(level.count ? 9 : 0, (level.count / total) * 100)}%` }} /></div><strong>{level.count}</strong></div>)}
        </div>
        <div className="risk-chart-foot"><Icon name="alert" size={14} />{levels[3].count + levels[2].count} high-risk actions need attention</div>
      </article>
    </div>
  );
}
