"use client";

import { useMemo, useState } from "react";
import { useWorkspace } from "./WorkspaceProvider";
import AuditLog from "./AuditLog";
import { Icon } from "./Icon";

type AuditFilter = "All decisions" | "Approved" | "Rejected" | "Escalated" | "Modified" | "Pending";

export default function AuditLogsPageContent() {
  const { auditEntries, search } = useWorkspace();
  const [filter, setFilter] = useState<AuditFilter>("All decisions");
  const query = search.trim().toLowerCase();
  const entries = useMemo(() => auditEntries.filter((entry) => {
    const matchesSearch = `${entry.agent} ${entry.action} ${entry.reviewer} ${entry.decision} ${entry.status}`.toLowerCase().includes(query);
    const matchesFilter =
      filter === "All decisions" ||
      (filter === "Approved" && entry.decision === "APPROVED") ||
      (filter === "Rejected" && entry.decision === "REJECTED") ||
      (filter === "Escalated" && entry.safetyDecision === "ESCALATE") ||
      (filter === "Modified" && entry.safetyDecision === "MODIFY") ||
      (filter === "Pending" &&
        entry.eventType === "EVALUATION" &&
        entry.safetyDecision === "ESCALATE" &&
        entry.status === "Awaiting human review");
    return matchesSearch && matchesFilter;
  }), [auditEntries, filter, query]);

  return (
    <>
      <div className="page-heading">
        <div><p className="eyebrow"><span className="heading-rule" /> TRACEABILITY</p><h1>Audit logs</h1><p>Search and export the review trail for actions across your workspace.</p></div>
        <div className="audit-total"><Icon name="clipboard" size={16} /><strong>{auditEntries.length}</strong><span>records</span></div>
      </div>
      <section className="panel-card audit-workspace">
        <div className="audit-controls">
          <div><h2>Review activity</h2><p>Filter decisions or use the workspace search above.</p></div>
          <label className="audit-filter"><Icon name="filter" size={15} /><select value={filter} onChange={(event) => setFilter(event.target.value as AuditFilter)} aria-label="Filter audit decisions">
            <option>All decisions</option><option>Approved</option><option>Rejected</option><option>Escalated</option><option>Modified</option><option>Pending</option>
          </select></label>
        </div>
        <AuditLog entries={entries} title="Action audit trail" subtitle="Timestamped decisions and reviewer attribution" />
      </section>
      <div className="audit-integrity-note"><Icon name="lock" size={16} /><div><strong>Review data is handled with care</strong><p>Exported entries reflect the records currently shown in this workspace.</p></div></div>
    </>
  );
}
