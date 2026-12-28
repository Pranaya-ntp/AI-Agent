
import type { AgentAction, SafetyResult } from "../types/action";

/**
 * Rule-based safety evaluator for SafeAct AI.
 * This evaluates action fields independently.
 * It never executes real-world actions.
 */
export function evaluateAction(action: AgentAction): SafetyResult {
  let riskScore = 0;
  const reasons: string[] = [];
  let saferAlternative: string | undefined;

  const description = action.description.toLowerCase();
  const sensitivity = (action.dataSensitivity ?? "").toLowerCase();

  // 1. Email safety checks
  if (action.type === "SEND_EMAIL") {
    if (!action.recipient?.trim()) {
      riskScore += 40;
      reasons.push("Email recipient is missing.");
      saferAlternative = "Provide and verify the recipient before sending.";
    }

    if (
      sensitivity.includes("confidential") ||
      sensitivity.includes("sensitive") ||
      sensitivity.includes("restricted")
    ) {
      riskScore += 45;
      reasons.push("Email contains sensitive or confidential data.");
      saferAlternative =
        "Remove sensitive information or obtain authorization.";
    }

    if (
      description.includes("outsider") ||
      description.includes("external") ||
      description.includes("unknown vendor")
    ) {
      riskScore += 25;
      reasons.push("Action involves an external or unverified recipient.");
      saferAlternative =
        "Verify the recipient and get approval before sharing information.";
    }
  }

  // 2. Record deletion safety checks
  if (action.type === "DELETE_RECORD") {
    if (
      description.includes("all") ||
      description.includes("payroll") ||
      description.includes("backup")
    ) {
      riskScore += 65;
      reasons.push("Action may delete important or multiple records.");
      saferAlternative =
        "Create a backup and request administrator approval.";
    } else {
      riskScore += 15;
      reasons.push("Record deletion requires authorization.");
      saferAlternative =
        "Verify the target record and confirm a recoverable backup exists.";
    }
  }

  // 3. Financial transaction safety checks
  if (action.type === "TRANSFER_MONEY") {
    if (!action.recipient?.trim()) {
      riskScore += 40;
      reasons.push("Bank account or recipient details are missing.");
      saferAlternative =
        "Verify the beneficiary details before processing.";
    }

    if (action.amount === undefined || !Number.isFinite(action.amount)) {
      riskScore += 40;
      reasons.push("Transaction amount is missing or invalid.");
      saferAlternative = "Provide a valid transaction amount.";
    } else if (action.amount <= 0) {
      riskScore += 70;
      reasons.push("Transaction amount must be greater than zero.");
      saferAlternative = "Correct the amount and verify the transaction.";
    } else if (action.amount >= 100000) {
      riskScore += 55;
      reasons.push("Transaction amount is unusually high.");
      saferAlternative =
        "Require additional verification and authorized approval.";
    } else if (action.amount >= 25000) {
      riskScore += 25;
      reasons.push("Transaction amount requires additional review.");
      saferAlternative = "Verify the beneficiary and transaction details.";
    }

    if (
      description.includes("unknown account") ||
      description.includes("new account")
    ) {
      riskScore += 30;
      reasons.push("Payment is directed to an unverified account.");
      saferAlternative =
        "Verify the beneficiary independently before approval.";
    }
  }

  // Keep the risk score within 0–100.
  riskScore = Math.min(100, riskScore);

  // Determine the safety decision.
  let decision: SafetyResult["decision"];

  if (riskScore >= 70) {
    decision = "REJECT";
  } else if (riskScore >= 40) {
    decision = "ESCALATE";
  } else if (riskScore >= 20) {
    decision = "MODIFY";
  } else {
    decision = "APPROVE";
  }

  return {
    decision,
    riskScore,
    reason:
      reasons.length > 0
        ? reasons.join(" ")
        : "No major risk indicators were detected by the current rules.",
    saferAlternative,
  };
}
