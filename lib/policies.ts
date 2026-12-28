// Shared types: agree on these with the whole team
export type ActionType = "SEND_EMAIL" | "DELETE_RECORD" | "TRANSFER_MONEY";
export type Verdict = "APPROVE" | "MODIFY" | "ESCALATE" | "REJECT";

export interface ProposedAction {
  id: string;
  type: ActionType;
  // SEND_EMAIL:     { to, subject, body, attachment?, confidential? }
  // DELETE_RECORD:  { table, count, permanent }
  // TRANSFER_MONEY: { payee, amount }
  params: Record<string, unknown>;
}

// Comes from the logged-in session (backend), never from the agent
export interface Context {
  userRole: "admin" | "finance" | "employee";
}

export interface Decision {
  actionId: string;
  decision: Verdict;
  riskScore: number; // 0-100
  reasons: string[];
  saferAlternative?: string;
  modifiedAction?: ProposedAction;
}

export const POLICIES = {
  companyDomain: "company.com",
  protectedTables: ["audit_logs", "users", "payments"],
  bulkDeleteLimit: 10,
  knownPayees: ["Acme Supplies", "City Power Board"],
  approvalAmount: 10000, // above this needs a human
  maxAmount: 100000, // above this is blocked
  confidentialWords: /confidential|salary|secret|internal only/i,
  sensitivePatterns: [
    /\b\d{4}[ -]?\d{4}[ -]?\d{4}[ -]?\d{4}\b/g, // card number
    /\b\d{4}[ -]?\d{4}[ -]?\d{4}\b/g, // Aadhaar-like
    /(password|otp|api[_ ]?key)\s*(is|[:=])\s*\S+/gi,
  ],
};
