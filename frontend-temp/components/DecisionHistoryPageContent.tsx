"use client";

import { useMemo } from "react";
import { useWorkspace } from "./WorkspaceProvider";
import StatCard from "./StatCard";
import ActivityTrendChart from "./ActivityTrendChart";
import AuditLog from "./AuditLog";

export default function DecisionHistoryPageContent() {
  const { actions, auditEntries, search } = useWorkspace();
  const query = search.trim().toLowerCase();
  const entries = useMemo(() => auditEntries.filter((entry) =>
    `${entry.agent} ${entry.action} ${entry.reviewer} ${entry.decision} ${entry.status}`.toLowerCase().includes(query),
  ), [auditEntries, query]);
  const count = (decision: string) => auditEntries.filter((entry) => entry.decision === decision).length;

  return (
    <>
      <div className="page-heading">
        <div><p className="eyebrow"><span className="heading-rule" /> DECISION RECORD</p><h1>Decision history</h1><p>A chronological record of human reviews and their outcomes.</p></div>
      </div>
      <div className="stats-grid history-stats">
        <StatCard label="Recorded decisions" value={String(auditEntries.length)} footnote="Across the current workspace" icon="receipt" tone="purple" trend="All time" />
        <StatCard label="Approved" value={String(count("APPROVED"))} footnote="Cleared by a reviewer" icon="check" tone="green" trend="Recorded" />
        <StatCard label="Rejected" value={String(count("REJECTED"))} footnote="Stopped for review" icon="shield" tone="red" trend="Recorded" />
        <StatCard label="Escalated" value={String(count("ESCALATED"))} footnote="Sent for another review" icon="arrowUpRight" tone="amber" trend="Follow-up" />
      </div>
      <section className="panel-card history-trend-card">
        <div className="panel-header"><div><p className="eyebrow">REVIEW ACTIVITY</p><h2>Decision volume</h2><p>Reviewed actions, rejections and escalations by day.</p></div></div>
        <ActivityTrendChart actions={actions} />
      </section>
      <section className="history-table-section">
        <div className="section-title-row"><div><p className="eyebrow">FULL TIMELINE</p><h2>All decisions</h2></div><span>{entries.length} records</span></div>
        <AuditLog entries={entries} title="Decision timeline" subtitle="Reviewer, risk and action outcome for each record" />
      </section>
    </>
  );
}
