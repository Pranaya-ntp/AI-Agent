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
  description: string;
  reason: string;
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
}
