// Shared by all members. Agree with the team before changing anything here.
export type ActionType = "SEND_EMAIL" | "DELETE_RECORD" | "TRANSFER_MONEY";

export type Decision = "APPROVE" | "MODIFY" | "REJECT" | "ESCALATE";

export interface AgentAction {
  id: string;
  type: ActionType;
  description: string;
  recipient?: string;
  amount?: number;
  dataSensitivity?: string;
}

export interface SafetyResult {
  decision: Decision;
  riskScore: number;
  reason: string;
  saferAlternative?: string;
}
