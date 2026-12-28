import {
  ApprovalNotEligibleError,
  AuditEntryNotFoundError,
  recordHumanReview,
  ReviewConflictError,
} from "../../../lib/member4/auditStore";
import { jsonResponse, readJsonBody } from "../../../lib/member4/http";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function POST(request: Request): Promise<Response> {
  const parsed = await readJsonBody(request);
  if ("response" in parsed) return parsed.response;

  if (!isRecord(parsed.value)) {
    return jsonResponse({ error: "Request body must be a JSON object." }, 400);
  }

  const { actionId, reviewer, decision } = parsed.value;
  if (
    typeof actionId !== "string" ||
    actionId.trim().length === 0 ||
    actionId.length > 128 ||
    typeof reviewer !== "string" ||
    reviewer.trim().length === 0 ||
    reviewer.length > 120 ||
    (decision !== "APPROVE" && decision !== "REJECT")
  ) {
    return jsonResponse(
      { error: "actionId, reviewer, and an APPROVE or REJECT decision are required." },
      400,
    );
  }

  try {
    const audit = recordHumanReview(actionId, reviewer.trim(), decision);
    return jsonResponse({
      actionId: audit.actionId,
      reviewer: audit.reviewer,
      decision: audit.reviewerDecision,
      status: audit.humanReviewStatus,
      reviewedAt: audit.reviewedAt,
    });
  } catch (error) {
    if (error instanceof AuditEntryNotFoundError) {
      return jsonResponse({ error: error.message }, 404);
    }
    if (
      error instanceof ReviewConflictError ||
      error instanceof ApprovalNotEligibleError
    ) {
      return jsonResponse({ error: error.message }, 409);
    }

    console.error("Unexpected error recording human review.", error);
    return jsonResponse({ error: "Unable to record human review." }, 500);
  }
}
