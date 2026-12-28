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
  decision: Verdict;
  riskScore: number;
  decisionReason: string;
  timestamp: string;
  humanApprovalRequired: boolean;
  humanReviewStatus: HumanReviewStatus;
  reviewer?: string;
  reviewerDecision?: "APPROVE" | "REJECT";
  reviewedAt?: string;
}

const entries = new Map<string, AuditEntry>();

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
): AuditEntry {
  if (entries.has(action.id)) {
    throw new DuplicateActionIdError("This action id has already been evaluated.");
  }

  const humanApprovalRequired = result.decision === "ESCALATE";
  const entry: AuditEntry = {
    actionId: action.id,
    actionType: action.type,
    proposedAction: copyAction(action),
    decision: result.decision,
    riskScore: result.riskScore,
    decisionReason: result.reasons.join(" "),
    timestamp: new Date().toISOString(),
    humanApprovalRequired,
    humanReviewStatus: humanApprovalRequired ? "PENDING" : "NOT_REQUIRED",
  };

  entries.set(action.id, entry);
  return {
    ...entry,
    proposedAction: copyAction(entry.proposedAction),
  };
}

export function getAuditEntry(actionId: string): AuditEntry | undefined {
  const entry = entries.get(actionId);
  if (!entry) return undefined;

  return {
    ...entry,
    proposedAction: copyAction(entry.proposedAction),
  };
}

export function recordHumanReview(
  actionId: string,
  reviewer: string,
  reviewerDecision: "APPROVE" | "REJECT",
): AuditEntry {
  const entry = entries.get(actionId);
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

  return {
    ...entry,
    proposedAction: copyAction(entry.proposedAction),
  };
}
