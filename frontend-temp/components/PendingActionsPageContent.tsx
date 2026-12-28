"use client";

import { useMemo, useState } from "react";
import { useWorkspace } from "./WorkspaceProvider";
import ActionCard from "./ActionCard";
import DecisionPanel from "./DecisionPanel";
import ApprovalButtons from "./ApprovalButtons";
import { Icon } from "./Icon";
import { useSessionProfile } from "./session";

type QueueFilter = "All actions" | "Awaiting review" | "High risk";

export default function PendingActionsPageContent() {
  const {
    actions,
    selectedId,
    search,
    selectAction,
    recordDecision,
    isWorking,
  } = useWorkspace();
  const profile = useSessionProfile();
  const [filter, setFilter] = useState<QueueFilter>("All actions");
  const [message, setMessage] = useState("");
  const selectedAction = actions.find((action) => action.id === selectedId) ?? actions[0];
  const visibleActions = useMemo(() => actions.filter((action) => {
    const text = `${action.name} ${action.agent} ${action.actionType} ${action.description} ${action.status}`.toLowerCase();
    const matchesSearch = text.includes(search.trim().toLowerCase());
    const matchesFilter =
      filter === "All actions" ||
      (filter === "Awaiting review" &&
        action.safetyDecision === "ESCALATE" &&
        action.humanReviewStatus === "PENDING") ||
      (filter === "High risk" && action.risk >= 60);
    return matchesSearch && matchesFilter;
  }), [actions, filter, search]);

  const applyDecision = async (decision: "APPROVED" | "REJECTED") => {
    if (!selectedAction) return;
    try {
      await recordDecision(
        selectedAction.id,
        decision,
        profile?.name ?? "Dashboard reviewer",
      );
      setMessage(
        `${decision === "APPROVED" ? "Approval" : "Rejection"} recorded for ${selectedAction.name}.`,
      );
      window.setTimeout(() => setMessage(""), 3400);
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Could not record this review.",
      );
    }
  };

  const filters: QueueFilter[] = ["All actions", "Awaiting review", "High risk"];
  const awaitingCount = actions.filter(
    (action) =>
      action.safetyDecision === "ESCALATE" &&
      action.humanReviewStatus === "PENDING",
  ).length;

  return (
    <>
      <div className="page-heading">
        <div><p className="eyebrow"><span className="heading-rule" /> HUMAN REVIEW</p><h1>Pending actions</h1><p>Inspect the context, weigh the risk and record a decision.</p></div>
        <span className="page-total"><strong>{awaitingCount}</strong> awaiting a decision</span>
      </div>
      {message && <div className="inline-notice" role="status"><Icon name="check" size={15} />{message}</div>}
      <div className="queue-toolbar">
        <div className="filter-tabs" role="group" aria-label="Filter actions">
          {filters.map((item) => <button key={item} className={filter === item ? "filter-tab-active" : ""} onClick={() => setFilter(item)}>{item}{item === "Awaiting review" && <span>{awaitingCount}</span>}</button>)}
        </div>
        <span className="queue-display-count"><Icon name="layers" size={14} /> Showing {visibleActions.length} of {actions.length} actions</span>
      </div>
      <div className="workbench-grid pending-workbench">
        <section className="action-list-card" aria-label="Action queue">
          <div className="card-heading"><div><h3>Action queue</h3><span>Select an item to inspect its complete request.</span></div><span className="queue-column-label">RISK / STATUS</span></div>
          <div className="action-list">
            {visibleActions.length ? visibleActions.map((action) => (
              <ActionCard key={action.id} action={action} selected={action.id === selectedId} onSelect={() => selectAction(action.id)} />
            )) : <div className="empty-state"><Icon name="search" size={20} /><strong>No actions found</strong><span>Change the filter or search phrase and try again.</span></div>}
          </div>
        </section>
        {selectedAction ? (
          <div className="decision-column">
            <DecisionPanel action={selectedAction} />
            <ApprovalButtons
              action={selectedAction}
              onApprove={() => void applyDecision("APPROVED")}
              onReject={() => void applyDecision("REJECTED")}
              isWorking={isWorking}
            />
          </div>
        ) : <div className="panel-card empty-state"><Icon name="inbox" size={22} /><strong>Select an action</strong><span>Choose an item from the queue to begin review.</span></div>}
      </div>
      <div className="review-principle"><Icon name="lock" size={15} /><span><strong>Decisions stay under your control.</strong> Review choices are recorded here and do not execute external actions.</span></div>
    </>
  );
}
