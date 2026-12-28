import { evaluateAction } from "../../../lib/safetyEngine";
import { recordEvaluation, DuplicateActionIdError } from "../../../lib/member4/auditStore";
import {
  ActionValidationError,
  adaptAgentAction,
  DEFAULT_EVALUATION_CONTEXT,
  validateAgentAction,
} from "../../../lib/member4/actionAdapter";
import { jsonResponse, readJsonBody } from "../../../lib/member4/http";

export async function POST(request: Request): Promise<Response> {
  const parsed = await readJsonBody(request);
  if ("response" in parsed) return parsed.response;

  try {
    const action = validateAgentAction(parsed.value);
    const decision = evaluateAction(
      adaptAgentAction(action),
      DEFAULT_EVALUATION_CONTEXT,
    );
    const audit = recordEvaluation(action, decision);

    return jsonResponse({
      actionId: action.id,
      decision: decision.decision,
      riskScore: decision.riskScore,
      reason: audit.decisionReason,
      ...(decision.saferAlternative
        ? { saferAlternative: decision.saferAlternative }
        : {}),
      humanApprovalRequired: audit.humanApprovalRequired,
    });
  } catch (error) {
    if (error instanceof ActionValidationError) {
      return jsonResponse({ error: error.message }, 400);
    }
    if (error instanceof DuplicateActionIdError) {
      return jsonResponse({ error: error.message }, 409);
    }

    console.error("Unexpected error evaluating action.", error);
    return jsonResponse({ error: "Unable to evaluate action." }, 500);
  }
}
