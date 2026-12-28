"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { AgentAction } from "@project/types/action";
import type { Verdict } from "@project/lib/policies";
import type {
  ActionDecision,
  ActionRecord,
  AuditEntry,
  DashboardSnapshot,
} from "./types";

interface WorkspaceContextValue {
  actions: ActionRecord[];
  auditEntries: AuditEntry[];
  metrics: DashboardSnapshot["metrics"];
  selectedId: string;
  search: string;
  isLoading: boolean;
  isWorking: boolean;
  error: string;
  setSearch: (value: string) => void;
  selectAction: (id: string) => void;
  clearError: () => void;
  refreshDashboard: () => Promise<void>;
  evaluateProposedAction: (action: AgentAction) => Promise<void>;
  recordDecision: (
    id: string,
    decision: "APPROVED" | "REJECTED",
    reviewer: string,
  ) => Promise<void>;
}

const emptyMetrics: DashboardSnapshot["metrics"] = {
  evaluatedActions: 0,
  unsafeActions: 0,
  unclassifiedActions: 0,
  preventedUnsafeActions: 0,
  safeActions: 0,
  falselyRejectedSafeActions: 0,
  preventionRatePercent: 0,
  falseRejectionRatePercent: 0,
  averageLatencyMs: 0,
};

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isVerdict(value: unknown): value is Verdict {
  return (
    value === "APPROVE" ||
    value === "MODIFY" ||
    value === "REJECT" ||
    value === "ESCALATE"
  );
}

function isAgentAction(value: unknown): value is AgentAction {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.description === "string" &&
    (value.type === "SEND_EMAIL" ||
      value.type === "DELETE_RECORD" ||
      value.type === "TRANSFER_MONEY")
  );
}

function isAuditEntry(value: unknown): value is DashboardSnapshot["actions"][number] {
  return (
    isRecord(value) &&
    typeof value.actionId === "string" &&
    isAgentAction(value.proposedAction) &&
    isVerdict(value.decision) &&
    typeof value.riskScore === "number" &&
    typeof value.decisionReason === "string" &&
    typeof value.timestamp === "string" &&
    typeof value.latencyMs === "number" &&
    typeof value.humanApprovalRequired === "boolean" &&
    typeof value.humanReviewStatus === "string"
  );
}

function isAuditEvent(value: unknown): value is DashboardSnapshot["auditEntries"][number] {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.actionId === "string" &&
    isAgentAction(value.proposedAction) &&
    isVerdict(value.decision) &&
    typeof value.riskScore === "number" &&
    typeof value.timestamp === "string" &&
    (value.eventType === "EVALUATION" || value.eventType === "HUMAN_REVIEW")
  );
}

function isDashboardSnapshot(value: unknown): value is DashboardSnapshot {
  if (
    !isRecord(value) ||
    !Array.isArray(value.actions) ||
    !Array.isArray(value.auditEntries)
  ) {
    return false;
  }

  const metrics = value.metrics;
  if (!isRecord(metrics)) return false;

  const metricKeys = [
    "evaluatedActions",
    "unsafeActions",
    "unclassifiedActions",
    "preventedUnsafeActions",
    "safeActions",
    "falselyRejectedSafeActions",
    "preventionRatePercent",
    "falseRejectionRatePercent",
    "averageLatencyMs",
  ];

  return (
    value.actions.every(isAuditEntry) &&
    value.auditEntries.every(isAuditEvent) &&
    metricKeys.every((key) => typeof metrics[key] === "number")
  );
}

function riskLevel(score: number): ActionRecord["riskLevel"] {
  if (score >= 85) return "CRITICAL";
  if (score >= 60) return "HIGH";
  if (score >= 30) return "MEDIUM";
  return "LOW";
}

function displayDecision(decision: Verdict): ActionDecision {
  switch (decision) {
    case "APPROVE":
      return "APPROVED";
    case "MODIFY":
      return "MODIFICATION REQUESTED";
    case "REJECT":
      return "REJECTED";
    case "ESCALATE":
      return "ESCALATED";
  }
}

function toActionRecord(
  entry: DashboardSnapshot["actions"][number],
): ActionRecord {
  const action = entry.proposedAction;
  const actionType: ActionRecord["actionType"] =
    action.type === "SEND_EMAIL"
      ? "Send Email"
      : action.type === "DELETE_RECORD"
        ? "Delete Record"
        : "Transfer Money";
  const reviewDecision =
    entry.humanReviewStatus === "APPROVED"
      ? "APPROVED"
      : entry.humanReviewStatus === "REJECTED"
        ? "REJECTED"
        : undefined;
  const decision = reviewDecision ?? displayDecision(entry.decision);
  const status =
    entry.humanReviewStatus === "APPROVED"
      ? `Approved by ${entry.reviewer ?? "reviewer"}`
      : entry.humanReviewStatus === "REJECTED"
        ? `Rejected by ${entry.reviewer ?? "reviewer"}`
        : entry.decision === "APPROVE"
          ? "Approved by safety engine"
          : entry.decision === "MODIFY"
            ? "Safer version recommended"
            : entry.decision === "REJECT"
              ? "Blocked by safety engine"
              : "Awaiting human review";

  return {
    id: entry.actionId,
    name: entry.scenarioName ?? action.description,
    agent: "Submitted action",
    actionType,
    risk: entry.riskScore,
    riskLevel: riskLevel(entry.riskScore),
    decision,
    status,
    timestamp: entry.timestamp,
    createdAt: entry.timestamp,
    description: action.description,
    reason: entry.decisionReason,
    safetyDecision: entry.decision,
    humanReviewStatus: entry.humanReviewStatus,
    reviewerDecision: entry.reviewerDecision,
    scenarioName: entry.scenarioName,
    classification: entry.classification,
    saferAlternative: entry.saferAlternative,
    recipient: action.recipient,
    amount: action.amount === undefined ? undefined : String(action.amount),
  };
}

function toAuditRecord(
  event: DashboardSnapshot["auditEntries"][number],
): AuditEntry {
  const isReview = event.eventType === "HUMAN_REVIEW";
  const decision = isReview
    ? event.reviewerDecision === "APPROVE"
      ? "APPROVED"
      : "REJECTED"
    : displayDecision(event.decision);

  return {
    id: event.id,
    timestamp: event.timestamp,
    agent: "Submitted action",
    action: event.scenarioName ?? event.proposedAction.description,
    risk: event.riskScore,
    decision,
    reviewer: event.reviewer,
    status: isReview
      ? `${decision === "APPROVED" ? "Approved" : "Rejected"} by ${event.reviewer}`
      : event.decision === "ESCALATE"
        ? "Awaiting human review"
        : "Safety decision recorded",
    eventType: event.eventType,
    safetyDecision: event.decision,
    reviewerDecision: event.reviewerDecision,
    reason: event.decisionReason,
  };
}

async function requestJson(
  url: string,
  init?: RequestInit,
): Promise<unknown> {
  const response = await fetch(url, {
    ...init,
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });
  const body: unknown = await response.json();

  if (!response.ok) {
    const message =
      isRecord(body) && typeof body.error === "string"
        ? body.error
        : `API request failed with status ${response.status}.`;
    throw new Error(message);
  }

  return body;
}

async function fetchDashboardSnapshot(): Promise<DashboardSnapshot> {
  const response = await requestJson("/api/dashboard");
  if (!isDashboardSnapshot(response)) {
    throw new Error("The dashboard API returned an invalid response.");
  }
  return response;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "An unexpected API error occurred.";
}

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [actions, setActions] = useState<ActionRecord[]>([]);
  const [auditEntries, setAuditEntries] = useState<AuditEntry[]>([]);
  const [metrics, setMetrics] = useState(emptyMetrics);
  const [selectedId, setSelectedId] = useState("");
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isWorking, setIsWorking] = useState(false);
  const [error, setError] = useState("");

  const commitSnapshot = useCallback((snapshot: DashboardSnapshot) => {
    const nextActions = snapshot.actions.map(toActionRecord);
    setActions(nextActions);
    setAuditEntries(snapshot.auditEntries.map(toAuditRecord));
    setMetrics(snapshot.metrics);
    setSelectedId((current) =>
      nextActions.some((action) => action.id === current)
        ? current
        : nextActions[0]?.id ?? "",
    );
    setError("");
  }, []);

  useEffect(() => {
    let cancelled = false;
    void fetchDashboardSnapshot()
      .then((snapshot) => {
        if (!cancelled) commitSnapshot(snapshot);
      })
      .catch((cause: unknown) => {
        if (!cancelled) setError(errorMessage(cause));
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [commitSnapshot]);

  const refreshDashboard = useCallback(async () => {
    try {
      commitSnapshot(await fetchDashboardSnapshot());
    } catch (cause) {
      setError(errorMessage(cause));
      throw cause;
    } finally {
      setIsLoading(false);
    }
  }, [commitSnapshot]);

  const evaluateProposedAction = useCallback(
    async (action: AgentAction) => {
      setIsWorking(true);
      setError("");
      try {
        await requestJson("/api/evaluate", {
          method: "POST",
          body: JSON.stringify(action),
        });
        await refreshDashboard();
      } catch (cause) {
        setError(errorMessage(cause));
        throw cause;
      } finally {
        setIsWorking(false);
      }
    },
    [refreshDashboard],
  );

  const recordDecision = useCallback(
    async (
      id: string,
      decision: "APPROVED" | "REJECTED",
      reviewer: string,
    ) => {
      const action = actions.find((candidate) => candidate.id === id);
      if (
        !action ||
        action.safetyDecision !== "ESCALATE" ||
        action.humanReviewStatus !== "PENDING"
      ) {
        throw new Error("Only actions awaiting human review can be approved or rejected.");
      }

      setIsWorking(true);
      setError("");
      try {
        await requestJson("/api/approval", {
          method: "POST",
          body: JSON.stringify({
            actionId: id,
            reviewer,
            decision: decision === "APPROVED" ? "APPROVE" : "REJECT",
          }),
        });
        await refreshDashboard();
      } catch (cause) {
        setError(errorMessage(cause));
        throw cause;
      } finally {
        setIsWorking(false);
      }
    },
    [actions, refreshDashboard],
  );

  const value = useMemo(
    () => ({
      actions,
      auditEntries,
      metrics,
      selectedId,
      search,
      isLoading,
      isWorking,
      error,
      setSearch,
      selectAction: setSelectedId,
      clearError: () => setError(""),
      refreshDashboard,
      evaluateProposedAction,
      recordDecision,
    }),
    [
      actions,
      auditEntries,
      metrics,
      selectedId,
      search,
      isLoading,
      isWorking,
      error,
      refreshDashboard,
      evaluateProposedAction,
      recordDecision,
    ],
  );

  return (
    <WorkspaceContext.Provider value={value}>
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const context = useContext(WorkspaceContext);
  if (!context) throw new Error("useWorkspace must be used within WorkspaceProvider.");
  return context;
}
