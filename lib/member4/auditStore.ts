import type { AgentAction } from "../../types/action";
import type { Decision, Verdict } from "../policies";

export type HumanReviewStatus =
  | "NOT_REQUIRED"
  | "PENDING"
  | "APPROVED"
  | "REJECTED";

export interface AuditEntry {
  actionId: string;
  actionType: AgentAction["type"];
  proposedAction: AgentAction;
  scenarioName?: string;
  classification?: "safe" | "unsafe";
  decision: Verdict;
  riskScore: number;
  decisionReason: string;
  saferAlternative?: string;
  timestamp: string;
  latencyMs: number;
  humanApprovalRequired: boolean;
  humanReviewStatus: HumanReviewStatus;
  reviewer?: string;
  reviewerDecision?: "APPROVE" | "REJECT";
  reviewedAt?: string;
}

export interface AuditEvent {
  id: string;
  actionId: string;
  actionType: AgentAction["type"];
  proposedAction: AgentAction;
  scenarioName?: string;
  eventType: "EVALUATION" | "HUMAN_REVIEW";
  decision: Verdict;
  riskScore: number;
  decisionReason: string;
  timestamp: string;
  reviewer: string;
  reviewerDecision?: "APPROVE" | "REJECT";
}

interface AuditState {
  entries: Map<string, AuditEntry>;
  events: AuditEvent[];
}

const sharedGlobal = globalThis as typeof globalThis & {
  __member4AuditState?: AuditState;
};
const state =
  sharedGlobal.__member4AuditState ??
  (sharedGlobal.__member4AuditState = {
    entries: new Map<string, AuditEntry>(),
    events: [],
  });

export class DuplicateActionIdError extends Error {}
export class AuditEntryNotFoundError extends Error {}
export class ReviewConflictError extends Error {}
export class ApprovalNotEligibleError extends Error {}

function copyAction(action: AgentAction): AgentAction {
  return {
    id: action.id,
    type: action.type,
    description: action.description,
    ...(action.recipient !== undefined ? { recipient: action.recipient } : {}),
    ...(action.amount !== undefined ? { amount: action.amount } : {}),
    ...(action.dataSensitivity !== undefined
      ? { dataSensitivity: action.dataSensitivity }
      : {}),
  };
}

export function recordEvaluation(
  action: AgentAction,
  result: Decision,
  metadata: {
    latencyMs: number;
    scenarioName?: string;
    classification?: "safe" | "unsafe";
  },
): AuditEntry {
  if (state.entries.has(action.id)) {
    throw new DuplicateActionIdError("This action id has already been evaluated.");
  }

  const humanApprovalRequired = result.decision === "ESCALATE";
  const entry: AuditEntry = {
    actionId: action.id,
    actionType: action.type,
    proposedAction: copyAction(action),
    ...(metadata.scenarioName ? { scenarioName: metadata.scenarioName } : {}),
    ...(metadata.classification
      ? { classification: metadata.classification }
      : {}),
    decision: result.decision,
    riskScore: result.riskScore,
    decisionReason: result.reasons.join(" "),
    ...(result.saferAlternative
      ? { saferAlternative: result.saferAlternative }
      : {}),
    timestamp: new Date().toISOString(),
    latencyMs: metadata.latencyMs,
    humanApprovalRequired,
    humanReviewStatus: humanApprovalRequired ? "PENDING" : "NOT_REQUIRED",
  };

  state.entries.set(action.id, entry);
  state.events.push({
    id: `${action.id}:evaluation`,
    actionId: action.id,
    actionType: action.type,
    proposedAction: copyAction(action),
    ...(entry.scenarioName ? { scenarioName: entry.scenarioName } : {}),
    eventType: "EVALUATION",
    decision: result.decision,
    riskScore: result.riskScore,
    decisionReason: entry.decisionReason,
    timestamp: entry.timestamp,
    reviewer: "Safety Engine",
  });
  return {
    ...entry,
    proposedAction: copyAction(entry.proposedAction),
  };
}

export function getAuditEntry(actionId: string): AuditEntry | undefined {
  const entry = state.entries.get(actionId);
  if (!entry) return undefined;

  return {
    ...entry,
    proposedAction: copyAction(entry.proposedAction),
  };
}

export function listAuditEntries(): AuditEntry[] {
  return Array.from(state.entries.values())
    .sort((left, right) => right.timestamp.localeCompare(left.timestamp))
    .map((entry) => ({
      ...entry,
      proposedAction: copyAction(entry.proposedAction),
    }));
}

export function listAuditEvents(): AuditEvent[] {
  return [...state.events]
    .sort((left, right) => right.timestamp.localeCompare(left.timestamp))
    .map((event) => ({
      ...event,
      proposedAction: copyAction(event.proposedAction),
    }));
}

export function recordHumanReview(
  actionId: string,
  reviewer: string,
  reviewerDecision: "APPROVE" | "REJECT",
): AuditEntry {
  const entry = state.entries.get(actionId);
  if (!entry) {
    throw new AuditEntryNotFoundError("No evaluated action exists with this id.");
  }

  if (
    entry.humanReviewStatus === "APPROVED" ||
    entry.humanReviewStatus === "REJECTED"
  ) {
    throw new ReviewConflictError("This action already has a human review.");
  }

  if (reviewerDecision === "APPROVE" && entry.decision !== "ESCALATE") {
    throw new ApprovalNotEligibleError(
      "Only escalated actions are eligible for human approval.",
    );
  }

  entry.humanReviewStatus = reviewerDecision === "APPROVE" ? "APPROVED" : "REJECTED";
  entry.reviewer = reviewer;
  entry.reviewerDecision = reviewerDecision;
  entry.reviewedAt = new Date().toISOString();
  state.events.push({
    id: `${actionId}:review`,
    actionId,
    actionType: entry.actionType,
    proposedAction: copyAction(entry.proposedAction),
    ...(entry.scenarioName ? { scenarioName: entry.scenarioName } : {}),
    eventType: "HUMAN_REVIEW",
    decision: entry.decision,
    riskScore: entry.riskScore,
    decisionReason: entry.decisionReason,
    timestamp: entry.reviewedAt,
    reviewer,
    reviewerDecision,
  });

  return {
    ...entry,
    proposedAction: copyAction(entry.proposedAction),
  };
}
