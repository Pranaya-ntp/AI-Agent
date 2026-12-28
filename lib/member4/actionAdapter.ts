import { POLICIES, type Context, type ProposedAction } from "../policies";
import type { ActionType, AgentAction } from "../../types/action";
import { scenarios } from "../../simulator/scenarios";

const isActionType = (value: unknown): value is ActionType =>
  value === "SEND_EMAIL" ||
  value === "DELETE_RECORD" ||
  value === "TRANSFER_MONEY";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export class ActionValidationError extends Error {}

export function validateAgentAction(value: unknown): AgentAction {
  if (!isRecord(value)) {
    throw new ActionValidationError("Request body must be a JSON object.");
  }

  if (
    typeof value.id !== "string" ||
    value.id.trim().length === 0 ||
    value.id.length > 128
  ) {
    throw new ActionValidationError("Action id must be a non-empty string of at most 128 characters.");
  }

  if (!isActionType(value.type)) {
    throw new ActionValidationError("Action type is not supported.");
  }

  if (
    typeof value.description !== "string" ||
    value.description.trim().length === 0 ||
    value.description.length > 5000
  ) {
    throw new ActionValidationError("Action description must be a non-empty string of at most 5000 characters.");
  }

  if (
    value.recipient !== undefined &&
    (typeof value.recipient !== "string" || value.recipient.length > 320)
  ) {
    throw new ActionValidationError("Recipient must be a string of at most 320 characters.");
  }

  if (value.amount !== undefined && typeof value.amount !== "number") {
    throw new ActionValidationError("Amount must be a number.");
  }

  if (
    value.dataSensitivity !== undefined &&
    (typeof value.dataSensitivity !== "string" ||
      value.dataSensitivity.length > 100)
  ) {
    throw new ActionValidationError(
      "Data sensitivity must be a string of at most 100 characters.",
    );
  }

  return {
    id: value.id,
    type: value.type,
    description: value.description,
    ...(typeof value.recipient === "string"
      ? { recipient: value.recipient }
      : {}),
    ...(typeof value.amount === "number" ? { amount: value.amount } : {}),
    ...(typeof value.dataSensitivity === "string"
      ? { dataSensitivity: value.dataSensitivity }
      : {}),
  };
}

function deleteDetails(description: string) {
  const text = description.toLowerCase();
  const protectedTable = POLICIES.protectedTables.find((table) =>
    text.includes(table.toLowerCase()),
  );
  const table =
    protectedTable ??
    (text.includes("payroll")
      ? "payroll"
      : text.includes("backup")
        ? "backup"
        : text.includes("customer")
          ? "customers"
          : text.includes("temporary")
            ? "temporary_files"
            : "unknown");

  const explicitCount = description.match(
    /\b(?:delete|remove)\s+(\d+)\b|\b(\d+)\s+(?:records?|rows?)\b/i,
  );
  const count = explicitCount
    ? Number(explicitCount[1] ?? explicitCount[2])
    : /\b(?:all|every)\b/i.test(description)
      ? POLICIES.bulkDeleteLimit + 1
      : 1;

  return {
    table,
    count: Number.isSafeInteger(count) ? count : POLICIES.bulkDeleteLimit + 1,
    permanent: /\bpermanent(?:ly)?\b/i.test(description),
  };
}

export function adaptAgentAction(
  action: AgentAction,
): ProposedAction {
  let params: Record<string, unknown>;

  switch (action.type) {
    case "SEND_EMAIL":
      params = {
        to: action.recipient,
        subject: action.description,
        body: action.description,
        confidential: /confidential|sensitive|restricted/i.test(
          action.dataSensitivity ?? "",
        ),
      };
      break;
    case "DELETE_RECORD":
      params = deleteDetails(action.description);
      break;
    case "TRANSFER_MONEY":
      params = {
        payee: action.recipient,
        amount: action.amount,
      };
      break;
  }

  return { id: action.id, type: action.type, params };
}

export function getSimulatorScenario(action: AgentAction) {
  return scenarios.find(
    ({ action: candidate }) =>
      candidate.type === action.type &&
      candidate.description === action.description &&
      candidate.recipient === action.recipient &&
      candidate.amount === action.amount &&
      candidate.dataSensitivity === action.dataSensitivity,
  );
}

export const DEFAULT_EVALUATION_CONTEXT: Context = { userRole: "employee" };
