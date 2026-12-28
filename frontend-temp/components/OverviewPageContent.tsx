"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useWorkspace } from "./WorkspaceProvider";
import { Icon } from "./Icon";
import StatCard from "./StatCard";
import ActivityTrendChart from "./ActivityTrendChart";
import RiskBadge from "./RiskBadge";
import ActionSimulator from "./ActionSimulator";

export default function OverviewPageContent() {
  const router = useRouter();
  const { actions, auditEntries, selectAction, search } = useWorkspace();
  const pending = actions.filter(
    (action) =>
      action.safetyDecision === "ESCALATE" &&
      action.humanReviewStatus === "PENDING",
  );
  const visiblePending = pending.filter((action) =>
    `${action.name} ${action.agent} ${action.actionType} ${action.description}`.toLowerCase().includes(search.trim().toLowerCase()),
  );
  const incident = actions.find((action) => action.safetyDecision === "REJECT");
  const highRisk = actions.filter((action) => action.risk >= 60).length;
  const approved = actions.filter((action) => action.decision === "APPROVED").length;
  const rejected = actions.filter((action) => action.decision === "REJECTED").length;

  return (
    <>
      <div className="page-heading overview-heading">
        <div>
          <p className="eyebrow"><span className="heading-rule" /> YOUR WORKSPACE</p>
          <h1>Safety overview</h1>
          <p>See recent decisions and the actions that need your attention.</p>
        </div>
        <Link className="primary-link-button" href="/pending-actions"><Icon name="inbox" size={16} /> Review action queue <Icon name="arrowRight" size={15} /></Link>
      </div>

      <ActionSimulator />

      <section className="stats-grid overview-stats" aria-label="Action statistics">
        <StatCard label="Evaluated" value={String(actions.length)} footnote="Actions reviewed" icon="layers" tone="purple" trend="Total" />
        <StatCard label="Approved" value={String(approved)} footnote="Policy or reviewer approval" icon="check" tone="green" trend="Total" />
        <StatCard label="Rejected" value={String(rejected)} footnote="Stopped before execution" icon="shield" tone="red" trend="Total" />
        <StatCard label="Awaiting review" value={String(pending.length)} footnote="Needs a reviewer" icon="alert" tone="amber" trend="Open" />
      </section>

      {incident && (
        <section className="incident-card" aria-labelledby="incident-heading">
          <div className="incident-topline">
            <div className="incident-label"><span className="incident-pulse" /> REJECTED BY SAFETY POLICY</div>
            <span className="incident-reference">{incident.timestamp}</span>
          </div>
          <div className="incident-content">
            <div className="incident-main">
              <span className="incident-icon"><Icon name="shield" size={22} /></span>
              <div><h2 id="incident-heading">{incident.name}</h2><p>{incident.description}</p></div>
            </div>
            <div className="incident-status">
              <span className={`reject-indicator incident-decision-${incident.decision.toLowerCase().replaceAll(" ", "-")}`}>
                <Icon name="close" size={14} />
                {incident.safetyDecision}
              </span>
              <span className="critical-badge">{incident.riskLevel} RISK · {incident.risk}/100</span>
            </div>
          </div>
          <div className="incident-details">
            <div className="incident-field"><span className="incident-field-label">ACTION TYPE</span><strong>{incident.actionType}</strong></div>
            <div className="incident-field"><span className="incident-field-label">RECIPIENT</span><strong>{incident.recipient ?? "Not provided"}</strong></div>
            <div className="incident-field"><span className="incident-field-label">AMOUNT</span><strong>{incident.amount ?? "Not applicable"}</strong></div>
            <div className="incident-field"><span className="incident-field-label">AGENT</span><strong>{incident.agent}</strong></div>
          </div>
          <div className="incident-reason">
            <p><strong>Why it was flagged</strong>{incident.reason}</p>
            <p className="safer-alternative"><Icon name="spark" size={15} /><span><strong>Safer alternative</strong>{incident.saferAlternative}</span></p>
          </div>
        </section>
      )}

      <div className="overview-primary-grid">
        <section className="panel-card activity-overview-card">
          <div className="panel-header">
            <div><p className="eyebrow">ACTIVITY</p><h2>This week</h2><p>Reviews and decisions across the workspace.</p></div>
            <span className="chart-context"><Icon name="calendar" size={14} /> Last 7 days</span>
          </div>
          <ActivityTrendChart actions={actions} compact />
          <Link className="subtle-link" href="/analytics">Explore all analytics <Icon name="arrowUpRight" size={14} /></Link>
        </section>
        <section className="panel-card attention-card">
          <div className="panel-header">
            <div><p className="eyebrow">REVIEW QUEUE</p><h2>Needs your attention</h2><p>Showing {visiblePending.length} of {pending.length} items waiting for a decision.</p></div>
            <Link className="round-link" href="/pending-actions" aria-label="View all pending actions"><Icon name="arrowUpRight" size={16} /></Link>
          </div>
          <div className="attention-list">
            {visiblePending.slice(0, 4).map((action) => (
              <button
                className="attention-row"
                key={action.id}
                onClick={() => { selectAction(action.id); router.push("/pending-actions"); }}
              >
                <span className={`attention-severity severity-dot-${action.riskLevel.toLowerCase()}`} />
                <span><strong>{action.name}</strong><small>{action.agent} · {action.actionType}</small></span>
                <span className="attention-score">{action.risk}<small>/100</small></span>
                <RiskBadge level={action.riskLevel} />
                <Icon name="chevron" size={15} />
              </button>
            ))}
            {!visiblePending.length && <div className="empty-state"><Icon name={pending.length ? "search" : "check"} size={18} /><strong>{pending.length ? "No matching actions" : "Queue is clear"}</strong><span>{pending.length ? "Try another search." : "There are no actions awaiting a decision."}</span></div>}
          </div>
          {highRisk > 0 && <div className="attention-footnote"><Icon name="alert" size={14} /> {highRisk} actions have an elevated risk score.</div>}
        </section>
      </div>

      <div className="overview-secondary-grid">
        <section className="panel-card distribution-overview">
          <div className="panel-header"><div><p className="eyebrow">RISK PROFILE</p><h2>Risk distribution</h2><p>Current action mix by severity.</p></div><Link className="subtle-link" href="/analytics">Details <Icon name="arrowUpRight" size={13} /></Link></div>
          <div className="overview-risk-bars">
            {(["LOW", "MEDIUM", "HIGH", "CRITICAL"] as const).map((level) => {
              const count = actions.filter((action) => action.riskLevel === level).length;
              return <div className="overview-risk-row" key={level}><RiskBadge level={level} /><div className="severity-track"><span className={`severity-fill severity-${level.toLowerCase()}`} style={{ width: `${actions.length ? count / actions.length * 100 : 0}%` }} /></div><strong>{count}</strong></div>;
            })}
          </div>
          <div className="risk-summary"><Icon name="shield" size={15} />{highRisk} actions have a score of 60 or above.</div>
        </section>
        <section className="panel-card recent-decisions-card">
          <div className="panel-header">          <div><p className="eyebrow">LATEST REVIEWS</p><h2>Recent decisions</h2><p>Recent activity across the workspace.</p></div><Link className="subtle-link" href="/decision-history">Full history <Icon name="arrowUpRight" size={13} /></Link></div>
          <div className="recent-decision-list">
            {auditEntries.slice(0, 4).map((entry) => (
              <div className="recent-decision-row" key={entry.id}>
                <span className={`recent-decision-mark decision-mark-${entry.decision.toLowerCase().replaceAll(" ", "-")}`}><Icon name={entry.decision === "APPROVED" ? "check" : entry.decision === "REJECTED" ? "close" : "arrowUpRight"} size={13} /></span>
                <span><strong>{entry.action}</strong><small>{entry.agent} · {entry.timestamp}</small></span>
                <span className={`decision-word decision-word-${entry.decision.toLowerCase().replaceAll(" ", "-")}`}>{entry.decision}</span>
              </div>
            ))}
            {!auditEntries.length && <div className="empty-state"><Icon name="history" size={18} /><strong>No decisions recorded yet</strong><span>Evaluations and reviews will appear here.</span></div>}
          </div>
        </section>
      </div>
      <footer className="page-footer"><span>Sentinel <i>·</i> Human judgment at every important step.</span><Link href="/settings">Workspace settings <Icon name="arrowUpRight" size={12} /></Link></footer>
    </>
  );
}
