"use client";

import { useMemo, useState } from "react";
import type { RiskLevel } from "./types";
import { Icon } from "./Icon";
import StatCard from "./StatCard";
import ActivityTrendChart from "./ActivityTrendChart";
import RiskBadge from "./RiskBadge";
import { useWorkspace } from "./WorkspaceProvider";

const severityLevels: RiskLevel[] = ["LOW", "MEDIUM", "HIGH", "CRITICAL"];

export default function AnalyticsDashboard() {
  const { actions, metrics, search } = useWorkspace();
  const [period, setPeriod] = useState<"week" | "month">("week");
  const [actionType, setActionType] = useState("All actions");
  const filteredActions = useMemo(
    () => actions.filter((action) => {
      const matchesType = actionType === "All actions" || action.actionType === actionType;
      const matchesSearch = `${action.name} ${action.agent} ${action.actionType} ${action.description}`.toLowerCase().includes(search.trim().toLowerCase());
      return matchesType && matchesSearch;
    }),
    [actions, actionType, search],
  );
  const total = filteredActions.length;
  const averageRisk = total
    ? Math.round(filteredActions.reduce((sum, action) => sum + action.risk, 0) / total)
    : 0;
  const decisions = [
    { label: "Approved", count: filteredActions.filter((action) => action.decision === "APPROVED").length, tone: "approved" },
    { label: "Rejected", count: filteredActions.filter((action) => action.decision === "REJECTED").length, tone: "rejected" },
    { label: "Escalated", count: filteredActions.filter((action) => action.safetyDecision === "ESCALATE").length, tone: "escalated" },
    { label: "Awaiting review", count: filteredActions.filter((action) => action.humanReviewStatus === "PENDING").length, tone: "waiting" },
    { label: "Modification requested", count: filteredActions.filter((action) => action.safetyDecision === "MODIFY").length, tone: "modified" },
  ];
  const riskCounts = severityLevels.map((level) => ({
    level,
    count: filteredActions.filter((action) => action.riskLevel === level).length,
  }));
  const actionTypeCounts = [
    { name: "Send Email", count: filteredActions.filter((action) => action.actionType === "Send Email").length, icon: "mail" as const },
    { name: "Delete Record", count: filteredActions.filter((action) => action.actionType === "Delete Record").length, icon: "trash" as const },
    { name: "Transfer Money", count: filteredActions.filter((action) => action.actionType === "Transfer Money").length, icon: "wallet" as const },
  ];
  const donutStops = total
    ? actionTypeCounts.reduce<{ stops: string[]; offset: number }>((state, item, index) => {
      const end = state.offset + (item.count / total) * 100;
      const colors = ["#8b6bb5", "#cbb8e8", "#d9a377"];
      state.stops.push(`${colors[index]} ${state.offset}% ${end}%`);
      state.offset = end;
      return state;
    }, { stops: [], offset: 0 }).stops.join(", ")
    : "#eee9f2 0 100%";

  return (
    <div className="analytics-page-content">
      <div className="page-heading analytics-heading">
        <div>
          <p className="eyebrow">MEASURE WHAT MATTERS</p>
          <h1>Security analytics</h1>
          <p>Patterns across reviewed actions, decisions and risk.</p>
        </div>
        <div className="analytics-filters">
          <label className="filter-select-label">
            <Icon name="filter" size={15} />
            <select value={actionType} onChange={(event) => setActionType(event.target.value)} aria-label="Filter analytics by action type">
              <option>All actions</option>
              <option>Send Email</option>
              <option>Delete Record</option>
              <option>Transfer Money</option>
            </select>
          </label>
          <div className="segmented-control" aria-label="Analytics period">
            <button className={period === "week" ? "segment-active" : ""} onClick={() => setPeriod("week")}>7 days</button>
            <button className={period === "month" ? "segment-active" : ""} onClick={() => setPeriod("month")}>30 days</button>
          </div>
        </div>
      </div>

      <div className="stats-grid analytics-metrics-grid" aria-label="Measured safety metrics">
        <StatCard
          label="Prevention rate"
          value={`${metrics.preventionRatePercent.toFixed(1)}%`}
          footnote={`${metrics.preventedUnsafeActions} of ${metrics.unsafeActions} unsafe actions blocked or escalated`}
          icon="shield"
          tone="green"
          trend="Recorded scenarios"
        />
        <StatCard
          label="False rejection rate"
          value={`${metrics.falseRejectionRatePercent.toFixed(1)}%`}
          footnote={`${metrics.falselyRejectedSafeActions} of ${metrics.safeActions} safe actions rejected`}
          icon="alert"
          tone="red"
          trend="Recorded scenarios"
        />
        <StatCard
          label="Average evaluation latency"
          value={`${metrics.averageLatencyMs.toFixed(2)} ms`}
          footnote={`${metrics.evaluatedActions} measured evaluations`}
          icon="activity"
          tone="purple"
          trend="Measured"
        />
      </div>

      <div className="stats-grid analytics-stat-grid">
        <StatCard label="Actions reviewed" value={String(total)} footnote="In the selected action set" icon="layers" tone="purple" trend="All agents" />
        <StatCard label="Average risk score" value={`${averageRisk}`} footnote="Out of 100 points" icon="target" tone="amber" trend={averageRisk >= 70 ? "Elevated" : "Measured"} />
        <StatCard label="Rejected" value={String(decisions[1].count)} footnote="Stopped for review" icon="shield" tone="red" trend="Action blocked" />
        <StatCard label="Awaiting review" value={String(decisions[3].count)} footnote="Requires a decision" icon="inbox" tone="green" trend="Current" />
      </div>

      <section className="panel-card analytics-trend-card">
        <div className="panel-header">
          <div><p className="eyebrow">ACTION VOLUME</p><h2>Review activity over time</h2><p>Actions reviewed alongside rejected and escalated decisions.</p></div>
          <span className="chart-context"><Icon name="calendar" size={14} /> Past {period === "week" ? "7 days" : "30 days"}</span>
        </div>
        <ActivityTrendChart actions={filteredActions} period={period} />
      </section>

      <div className="analytics-chart-grid">
        <section className="panel-card analytics-type-card">
          <div className="panel-header"><div><p className="eyebrow">ACTION MIX</p><h2>What agents are doing</h2><p>Breakdown by requested action type.</p></div></div>
          <div className="type-chart-content">
            <div className="large-donut" style={{ background: `conic-gradient(${donutStops})` }}>
              <div><strong>{total}</strong><span>actions</span></div>
            </div>
            <div className="type-chart-legend">
              {actionTypeCounts.map((item, index) => (
                <div className="type-legend-row" key={item.name}>
                  <span className={`legend-dot legend-color-${index}`} />
                  <Icon name={item.icon} size={15} />
                  <span>{item.name}</span>
                  <strong>{item.count}</strong>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="panel-card analytics-risk-card">
          <div className="panel-header"><div><p className="eyebrow">RISK PROFILE</p><h2>Risk by severity</h2><p>Share of actions at each level.</p></div></div>
          <div className="severity-chart">
            {riskCounts.map((item) => (
              <div className="severity-row" key={item.level}>
                <RiskBadge level={item.level} />
                <div className="severity-track"><span className={`severity-fill severity-${item.level.toLowerCase()}`} style={{ width: `${total ? (item.count / total) * 100 : 0}%` }} /></div>
                <strong>{item.count}</strong>
                <small>{total ? Math.round((item.count / total) * 100) : 0}%</small>
              </div>
            ))}
          </div>
          <div className="risk-summary"><Icon name="shield" size={15} /><span>{riskCounts[2].count + riskCounts[3].count} high or critical actions warrant careful review.</span></div>
        </section>

        <section className="panel-card outcome-chart-card">
          <div className="panel-header"><div><p className="eyebrow">REVIEW OUTCOMES</p><h2>Decision breakdown</h2><p>Current status of filtered actions.</p></div></div>
          <div className="outcome-stacked-bar" role="img" aria-label={decisions.map((item) => `${item.label}: ${item.count}`).join(", ")}>
            {decisions.map((item) => <span key={item.label} className={`stacked-${item.tone}`} style={{ width: `${total ? (item.count / total) * 100 : 0}%` }} title={`${item.label}: ${item.count}`} />)}
          </div>
          <div className="outcome-chart-legend">
            {decisions.map((item) => <div key={item.label}><i className={`stacked-dot-${item.tone}`} /><span>{item.label}</span><strong>{item.count}</strong></div>)}
          </div>
        </section>

        <section className="panel-card highest-risk-card">
          <div className="panel-header"><div><p className="eyebrow">NEEDS ATTENTION</p><h2>Highest risk actions</h2><p>Sorted by risk score.</p></div></div>
          <ol className="highest-risk-list">
            {[...filteredActions].sort((a, b) => b.risk - a.risk).slice(0, 4).map((action) => (
              <li key={action.id}>
                <span className="highest-risk-score">{action.risk}</span>
                <span><strong>{action.name}</strong><small>{action.agent}</small></span>
                <RiskBadge level={action.riskLevel} />
              </li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  );
}
