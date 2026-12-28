import type {
  AuditEntry as ApiAuditEntry,
  AuditEvent as ApiAuditEvent,
} from "@project/lib/member4/auditStore";
import type { EvaluationMetrics } from "@project/lib/member4/metrics";
import type { Verdict } from "@project/lib/policies";

export type RiskLevel = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
export type ActionDecision =
  | "PENDING"
  | "APPROVED"
  | "REJECTED"
  | "MODIFICATION REQUESTED"
  | "ESCALATED";

export interface ActionRecord {
  id: string;
  name: string;
  agent: string;
  actionType: "Send Email" | "Delete Record" | "Transfer Money";
  risk: number;
  riskLevel: RiskLevel;
  decision: ActionDecision;
  status: string;
  timestamp: string;
  createdAt?: string;
  description: string;
  reason: string;
  safetyDecision?: Verdict;
  humanReviewStatus?: "NOT_REQUIRED" | "PENDING" | "APPROVED" | "REJECTED";
  reviewerDecision?: "APPROVE" | "REJECT";
  scenarioName?: string;
  classification?: "safe" | "unsafe";
  saferAlternative?: string;
  recipient?: string;
  amount?: string;
}

export interface AuditEntry {
  id: string;
  timestamp: string;
  agent: string;
  action: string;
  risk: number;
  decision: ActionDecision;
  reviewer: string;
  status: string;
  eventType?: "EVALUATION" | "HUMAN_REVIEW";
  safetyDecision?: Verdict;
  reviewerDecision?: "APPROVE" | "REJECT";
  reason?: string;
}

export interface DashboardSnapshot {
  actions: ApiAuditEntry[];
  auditEntries: ApiAuditEvent[];
  metrics: EvaluationMetrics;
}
