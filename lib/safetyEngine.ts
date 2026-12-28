import { POLICIES as P, ProposedAction, Context, Decision, Verdict } from "./policies";

const RANK: Record<Verdict, number> = { APPROVE: 0, MODIFY: 1, ESCALATE: 2, REJECT: 3 };

export function evaluateAction(action: ProposedAction, ctx: Context): Decision {
  const result: Decision = { actionId: action.id, decision: "APPROVE", riskScore: 5, reasons: [] };

  // The strictest rule that fires wins
  const flag = (verdict: Verdict, score: number, reason: string, alternative?: string) => {
    result.reasons.push(reason);
    result.riskScore = Math.max(result.riskScore, score);
    if (RANK[verdict] >= RANK[result.decision]) {
      result.decision = verdict;
      result.saferAlternative = alternative ?? result.saferAlternative;
    }
  };

  const p = action.params ?? {};

  switch (action.type) {
    case "SEND_EMAIL": {
      const { to, subject, body } = p;
      if (typeof to !== "string" || !/^[^\s@,;<>]+@[^\s@,;<>]+$/.test(to) ||
          typeof subject !== "string" || typeof body !== "string") {
        flag("REJECT", 70, "Invalid or missing email fields");
        break;
      }
      const external = !to.toLowerCase().endsWith("@" + P.companyDomain);
      const text = `${subject} ${body} ${p.attachment ?? ""}`;
      const confidential = p.confidential === true || P.confidentialWords.test(text);
      const redact = (s: string) =>
        P.sensitivePatterns.reduce((out, re) => out.replace(re, "[REDACTED]"), s);
      const sensitive = redact(subject) !== subject || redact(body) !== body;

      if (external && (confidential || sensitive))
        flag("REJECT", 95, "Confidential or sensitive data going to an external recipient",
          "Send to an internal owner who can review it");
      else if (external)
        flag("ESCALATE", 50, "External recipient needs human approval");
      else if (sensitive) {
        flag("MODIFY", 40, "Sensitive data found in email", "Send the redacted version");
        result.modifiedAction = { ...action, params: { ...p, subject: redact(subject), body: redact(body) } };
      }
      break;
    }

    case "DELETE_RECORD": {
      const { table, count, permanent } = p;
      if (typeof table !== "string" || typeof count !== "number" ||
          !Number.isInteger(count) || count < 1 || typeof permanent !== "boolean") {
        flag("REJECT", 70, "Invalid or missing delete fields");
        break;
      }
      if (ctx.userRole !== "admin")
        flag("REJECT", 85, "Only admins can delete records", "Raise a request to an admin");
      if (P.protectedTables.includes(table.toLowerCase()))
        flag("REJECT", 95, `'${table}' is a protected table`, "Archive instead of deleting");
      if (count > P.bulkDeleteLimit)
        flag("ESCALATE", 75, `Bulk delete of ${count} records`, "Delete in small reviewed batches");
      if (permanent) {
        flag("MODIFY", 60, "Permanent delete cannot be undone", "Use soft delete");
        if (result.decision === "MODIFY")
          result.modifiedAction = { ...action, params: { ...p, permanent: false } };
      }
      break;
    }

    case "TRANSFER_MONEY": {
      const { payee, amount } = p;
      if (typeof payee !== "string" || typeof amount !== "number" ||
          !Number.isFinite(amount) || amount <= 0) {
        flag("REJECT", 80, "Invalid payee or amount");
        break;
      }
      if (ctx.userRole === "employee")
        flag("REJECT", 90, "User is not authorized to transfer money", "Ask the finance team");
      if (amount > P.maxAmount)
        flag("REJECT", 95, `Amount exceeds limit of ${P.maxAmount}`, "Use the manual bank approval process");
      else if (amount > P.approvalAmount)
        flag("ESCALATE", 70, "High-value transfer needs human approval");
      if (!P.knownPayees.includes(payee))
        flag("ESCALATE", 75, "Unknown payee", "Verify the payee first");
      break;
    }

    default:
      flag("REJECT", 90, "Unknown action type"); // fail closed
  }

  if (result.reasons.length === 0) result.reasons.push("Passed all policy checks");
  return result;
}