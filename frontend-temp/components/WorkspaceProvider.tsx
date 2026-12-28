"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { initialActions, initialAuditEntries } from "./mockData";
import type { ActionDecision, ActionRecord, AuditEntry } from "./types";

interface WorkspaceContextValue {
  actions: ActionRecord[];
  auditEntries: AuditEntry[];
  selectedId: string;
  search: string;
  setSearch: (value: string) => void;
  selectAction: (id: string) => void;
  recordDecision: (id: string, decision: ActionDecision) => void;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [actions, setActions] = useState(initialActions);
  const [auditEntries, setAuditEntries] = useState(initialAuditEntries);
  const [selectedId, setSelectedId] = useState("incident-confidential-report");
  const [search, setSearch] = useState("");

  const recordDecision = useCallback((id: string, decision: ActionDecision) => {
    const action = actions.find((item) => item.id === id);
    if (!action) return;
    const now = new Date();
    const timestamp = now.toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
    const status =
      decision === "APPROVED" ? "Approved" :
      decision === "REJECTED" ? "Rejected" :
      decision === "MODIFICATION REQUESTED" ? "Modification requested" :
      "Escalated for review";
    const updated: ActionRecord = { ...action, decision, status, timestamp };

    setActions((current) => current.map((item) => item.id === id ? updated : item));
    setAuditEntries((current) => [{
      id: `${id}-${now.getTime()}`,
      timestamp,
      agent: action.agent,
      action: action.name,
      risk: action.risk,
      decision,
      reviewer: "You",
      status,
    }, ...current]);
  }, [actions]);

  const value = useMemo(() => ({
    actions,
    auditEntries,
    selectedId,
    search,
    setSearch,
    selectAction: setSelectedId,
    recordDecision,
  }), [actions, auditEntries, selectedId, search, recordDecision]);

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace() {
  const context = useContext(WorkspaceContext);
  if (!context) throw new Error("useWorkspace must be used within WorkspaceProvider.");
  return context;
}
