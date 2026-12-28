"use client";

import type { AuditEntry } from "./types";
import RiskBadge from "./RiskBadge";
import { Icon } from "./Icon";

interface AuditLogProps {
  entries: AuditEntry[];
  title?: string;
  subtitle?: string;
}

function exportEntries(entries: AuditEntry[]) {
  const columns = ["Timestamp", "Agent", "Action", "Risk Score", "Decision", "Reviewer", "Status"];
  const escapeCell = (value: string | number) => `"${String(value).replaceAll('"', '""')}"`;
  const rows = entries.map((entry) => [
    entry.timestamp,
    entry.agent,
    entry.action,
    entry.risk,
    entry.decision,
    entry.reviewer,
    entry.status,
  ]);
  const csv = [columns, ...rows].map((row) => row.map(escapeCell).join(",")).join("\r\n");
  const file = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(file);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "sentinel-ai-review-history.csv";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function AuditLog({
  entries,
  title = "Recent decision log",
  subtitle = "Review activity and outcomes",
}: AuditLogProps) {
  return (
    <div className="audit-table-card">
      <div className="audit-table-top">
        <div><h3>{title}</h3><span>{subtitle}</span></div>
        <div className="audit-table-actions">
          <span className="audit-count"><Icon name="clipboard" size={14} /> {entries.length} entries</span>
          <button className="outline-button" disabled={!entries.length} onClick={() => exportEntries(entries)}>
            <Icon name="download" size={14} /> Export CSV
          </button>
        </div>
      </div>
      <div className="table-scroll">
        <table className="audit-table">
          <thead><tr><th>TIMESTAMP</th><th>AGENT</th><th>ACTION</th><th>RISK SCORE</th><th>DECISION</th><th>REVIEWER</th><th>STATUS</th></tr></thead>
          <tbody>
            {entries.map((entry) => (
              <tr key={entry.id}>
                <td className="table-time">{entry.timestamp}</td>
                <td><span className="table-agent-avatar">{entry.agent.slice(0, 1)}</span>{entry.agent}</td>
                <td className="table-action">{entry.action}</td>
                <td><span className="table-score">{entry.risk}</span><RiskBadge level={entry.risk >= 85 ? "CRITICAL" : entry.risk >= 60 ? "HIGH" : entry.risk >= 30 ? "MEDIUM" : "LOW"} /></td>
                <td><span className={`table-decision table-${entry.decision.toLowerCase().replaceAll(" ", "-")}`}><i />{entry.decision}</span></td>
                <td>{entry.reviewer}</td>
                <td><span className="audit-status"><Icon name="check" size={12} />{entry.status}</span></td>
              </tr>
            ))}
            {!entries.length && <tr><td className="table-empty" colSpan={7}>No records match this search or filter.</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="audit-footer"><Icon name="lock" size={13} /> Review decisions are shown with their timestamps and reviewer attribution.</div>
    </div>
  );
}
