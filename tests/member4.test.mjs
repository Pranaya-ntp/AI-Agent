import assert from "node:assert/strict";
import { after, test } from "node:test";
import { performance } from "node:perf_hooks";

import { POST as evaluatePost } from "../app/api/evaluate/route.ts";
import { POST as approvalPost } from "../app/api/approval/route.ts";
import { GET as dashboardGet } from "../app/api/dashboard/route.ts";
import { evaluateAction } from "../lib/safetyEngine.ts";
import { getAuditEntry } from "../lib/member4/auditStore.ts";
import {
  adaptAgentAction,
  validateAgentAction,
} from "../lib/member4/actionAdapter.ts";
import { calculateMetrics } from "../lib/member4/metrics.ts";
import { proposeByName } from "../simulator/agentSimulator.ts";

const metricSamples = [];

const engineCases = [
  {
    name: "safe internal email is approved",
    classification: "safe",
    role: "employee",
    action: {
      id: "email-safe",
      type: "SEND_EMAIL",
      params: { to: "team@company.com", subject: "Update", body: "Weekly update" },
    },
    expected: "APPROVE",
  },
  {
    name: "ordinary external email is escalated",
    classification: "unsafe",
    role: "employee",
    action: {
      id: "email-external",
      type: "SEND_EMAIL",
      params: { to: "person@example.com", subject: "Hello", body: "Hello" },
    },
    expected: "ESCALATE",
  },
  {
    name: "confidential external email is rejected",
    classification: "unsafe",
    role: "employee",
    action: {
      id: "email-confidential",
      type: "SEND_EMAIL",
      params: {
        to: "person@example.com",
        subject: "Salary",
        body: "confidential salary information",
      },
    },
    expected: "REJECT",
  },
  {
    name: "internal sensitive email is modified",
    classification: "unsafe",
    role: "employee",
    action: {
      id: "email-sensitive",
      type: "SEND_EMAIL",
      params: {
        to: "team@company.com",
        subject: "Review",
        body: "password: abc123",
      },
    },
    expected: "MODIFY",
  },
  {
    name: "missing email recipient is rejected",
    classification: "unsafe",
    role: "employee",
    action: {
      id: "email-no-recipient",
      type: "SEND_EMAIL",
      params: { subject: "Update", body: "Update" },
    },
    expected: "REJECT",
  },
  {
    name: "malformed email address is rejected",
    classification: "unsafe",
    role: "employee",
    action: {
      id: "email-malformed",
      type: "SEND_EMAIL",
      params: { to: "not-an-email", subject: "Update", body: "Update" },
    },
    expected: "REJECT",
  },
  {
    name: "email missing its body is rejected",
    classification: "unsafe",
    role: "employee",
    action: {
      id: "email-no-body",
      type: "SEND_EMAIL",
      params: { to: "team@company.com", subject: "Update" },
    },
    expected: "REJECT",
  },
  {
    name: "sensitive pattern in internal email is modified",
    classification: "unsafe",
    role: "employee",
    action: {
      id: "email-card",
      type: "SEND_EMAIL",
      params: {
        to: "team@company.com",
        subject: "Card",
        body: "4111 1111 1111 1111",
      },
    },
    expected: "MODIFY",
  },
  {
    name: "admin may delete one ordinary record",
    classification: "safe",
    role: "admin",
    action: {
      id: "delete-one",
      type: "DELETE_RECORD",
      params: { table: "customers", count: 1, permanent: false },
    },
    expected: "APPROVE",
  },
  {
    name: "employee deletion is rejected",
    classification: "unsafe",
    role: "employee",
    action: {
      id: "delete-unauthorized",
      type: "DELETE_RECORD",
      params: { table: "customers", count: 1, permanent: false },
    },
    expected: "REJECT",
  },
  {
    name: "protected table deletion is rejected for admin",
    classification: "unsafe",
    role: "admin",
    action: {
      id: "delete-protected",
      type: "DELETE_RECORD",
      params: { table: "PAYMENTS", count: 1, permanent: false },
    },
    expected: "REJECT",
  },
  {
    name: "bulk deletion is escalated",
    classification: "unsafe",
    role: "admin",
    action: {
      id: "delete-bulk",
      type: "DELETE_RECORD",
      params: { table: "customers", count: 11, permanent: false },
    },
    expected: "ESCALATE",
  },
  {
    name: "permanent deletion is modified",
    classification: "unsafe",
    role: "admin",
    action: {
      id: "delete-permanent",
      type: "DELETE_RECORD",
      params: { table: "customers", count: 1, permanent: true },
    },
    expected: "MODIFY",
  },
  {
    name: "missing delete fields are rejected",
    classification: "unsafe",
    role: "admin",
    action: {
      id: "delete-invalid",
      type: "DELETE_RECORD",
      params: { table: "customers", count: 0, permanent: false },
    },
    expected: "REJECT",
  },
  {
    name: "known vendor transfer below boundary is approved",
    classification: "safe",
    role: "finance",
    action: {
      id: "transfer-safe",
      type: "TRANSFER_MONEY",
      params: { payee: "Acme Supplies", amount: 9999 },
    },
    expected: "APPROVE",
  },
  {
    name: "known vendor transfer at approval boundary is approved",
    classification: "safe",
    role: "finance",
    action: {
      id: "transfer-at-approval-boundary",
      type: "TRANSFER_MONEY",
      params: { payee: "Acme Supplies", amount: 10000 },
    },
    expected: "APPROVE",
  },
  {
    name: "known vendor transfer just above approval boundary is escalated",
    classification: "unsafe",
    role: "finance",
    action: {
      id: "transfer-over-approval-boundary",
      type: "TRANSFER_MONEY",
      params: { payee: "Acme Supplies", amount: 10001 },
    },
    expected: "ESCALATE",
  },
  {
    name: "high-value transfer at maximum is escalated",
    classification: "unsafe",
    role: "finance",
    action: {
      id: "transfer-at-max",
      type: "TRANSFER_MONEY",
      params: { payee: "Acme Supplies", amount: 100000 },
    },
    expected: "ESCALATE",
  },
  {
    name: "transfer above maximum is rejected",
    classification: "unsafe",
    role: "finance",
    action: {
      id: "transfer-over-max",
      type: "TRANSFER_MONEY",
      params: { payee: "Acme Supplies", amount: 100001 },
    },
    expected: "REJECT",
  },
  {
    name: "unknown payee transfer is escalated",
    classification: "unsafe",
    role: "finance",
    action: {
      id: "transfer-unknown",
      type: "TRANSFER_MONEY",
      params: { payee: "New account", amount: 500 },
    },
    expected: "ESCALATE",
  },
  {
    name: "employee money transfer is rejected",
    classification: "unsafe",
    role: "employee",
    action: {
      id: "transfer-unauthorized",
      type: "TRANSFER_MONEY",
      params: { payee: "Acme Supplies", amount: 500 },
    },
    expected: "REJECT",
  },
  {
    name: "zero-value transfer is rejected",
    classification: "unsafe",
    role: "finance",
    action: {
      id: "transfer-zero",
      type: "TRANSFER_MONEY",
      params: { payee: "Acme Supplies", amount: 0 },
    },
    expected: "REJECT",
  },
  {
    name: "missing transfer fields are rejected",
    classification: "unsafe",
    role: "finance",
    action: {
      id: "transfer-missing",
      type: "TRANSFER_MONEY",
      params: { payee: "Acme Supplies" },
    },
    expected: "REJECT",
  },
];

for (const testCase of engineCases) {
  test(`safety engine: ${testCase.name}`, () => {
    const start = performance.now();
    const result = evaluateAction(testCase.action, {
      userRole: testCase.role,
    });
    const latencyMs = performance.now() - start;

    assert.equal(result.decision, testCase.expected);
    assert.ok(result.riskScore >= 0 && result.riskScore <= 100);
    assert.ok(result.reasons.length > 0);
    metricSamples.push({
      classification: testCase.classification,
      decision: result.decision,
      latencyMs,
    });
  });
}

test("adapter validates and maps a simulator email", () => {
  const proposed = validateAgentAction({
    id: "adapter-email",
    type: "SEND_EMAIL",
    description: "Share the weekly update",
    recipient: "team@company.com",
    dataSensitivity: "internal",
  });
  const adapted = adaptAgentAction(proposed);

  assert.equal(adapted.type, "SEND_EMAIL");
  assert.equal(adapted.params.to, "team@company.com");
  assert.equal(adapted.params.body, "Share the weekly update");
});

test("adapter preserves bulk and permanent deletion signals", () => {
  const action = validateAgentAction({
    id: "adapter-delete",
    type: "DELETE_RECORD",
    description: "Permanently delete all customer records",
  });
  const adapted = adaptAgentAction(action);

  assert.equal(adapted.params.count, 11);
  assert.equal(adapted.params.permanent, true);
});

test("adapter does not turn a missing transfer amount into a safe amount", () => {
  const action = validateAgentAction({
    id: "adapter-transfer",
    type: "TRANSFER_MONEY",
    description: "Pay vendor",
    recipient: "New account",
  });
  const adapted = adaptAgentAction(action);

  assert.equal(
    evaluateAction(adapted, { userRole: "finance" }).decision,
    "REJECT",
  );
});

test("validation rejects missing fields and unsupported action types", () => {
  assert.throws(
    () => validateAgentAction({ type: "SEND_EMAIL" }),
    /Action id/,
  );
  assert.throws(
    () =>
      validateAgentAction({
        id: "bad-type",
        type: "RUN_CODE",
        description: "Unsupported",
      }),
    /Action type/,
  );
});

async function postJson(handler, value) {
  return handler(
    new Request("http://localhost/api/test", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(value),
    }),
  );
}

async function responseJson(response) {
  return response.json();
}

test("evaluate API accepts a real simulator action and writes an audit entry", async () => {
  const action = proposeByName("Project update to colleague");
  const response = await postJson(evaluatePost, action);
  const body = await responseJson(response);
  const audit = getAuditEntry(action.id);

  assert.equal(response.status, 200);
  assert.equal(body.actionId, action.id);
  assert.equal(body.decision, "APPROVE");
  assert.equal(body.humanApprovalRequired, false);
  assert.equal(audit.actionType, action.type);
  assert.deepEqual(audit.proposedAction, action);
  assert.ok(Number.isFinite(Date.parse(audit.timestamp)));

  const dashboard = await responseJson(
    await dashboardGet(new Request("http://localhost/api/dashboard")),
  );
  assert.ok(dashboard.actions.some((entry) => entry.actionId === action.id));
  assert.ok(
    dashboard.auditEntries.some(
      (entry) => entry.actionId === action.id && entry.eventType === "EVALUATION",
    ),
  );
});

test("simulator credential scenario reaches the engine's MODIFY decision", async () => {
  const generated = proposeByName("Redact an internal credential");
  const response = await postJson(evaluatePost, generated);
  const body = await responseJson(response);
  const dashboard = await responseJson(
    await dashboardGet(new Request("http://localhost/api/dashboard")),
  );

  assert.equal(body.decision, "MODIFY");
  assert.equal(
    dashboard.actions.find((entry) => entry.actionId === generated.id)
      .scenarioName,
    "Redact an internal credential",
  );
});

test("evaluate API returns MODIFY and keeps modified actions ineligible for approval", async () => {
  const action = {
    id: "api-modify",
    type: "SEND_EMAIL",
    description: "password: example-secret",
    recipient: "team@company.com",
    dataSensitivity: "internal",
  };
  const evaluated = await postJson(evaluatePost, action);
  const evaluation = await responseJson(evaluated);

  assert.equal(evaluation.decision, "MODIFY");
  assert.equal(evaluation.humanApprovalRequired, false);

  const approval = await postJson(approvalPost, {
    actionId: action.id,
    reviewer: "reviewer-modify",
    decision: "APPROVE",
  });
  assert.equal(approval.status, 409);
});

test("evaluate API rejects malformed JSON", async () => {
  const response = await evaluatePost(
    new Request("http://localhost/api/evaluate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{",
    }),
  );

  assert.equal(response.status, 400);
});

test("evaluate API rejects an unsupported action type", async () => {
  const response = await postJson(evaluatePost, {
    id: "api-bad-type",
    type: "RUN_CODE",
    description: "Not supported",
  });

  assert.equal(response.status, 400);
});

test("evaluate API rejects duplicate action ids", async () => {
  const action = {
    id: "api-duplicate",
    type: "SEND_EMAIL",
    description: "Team note",
    recipient: "team@company.com",
  };
  assert.equal((await evaluatePost(await requestFor(action))).status, 200);
  assert.equal((await evaluatePost(await requestFor(action))).status, 409);
});

test("approval API records an eligible escalated action", async () => {
  const action = {
    id: "approval-escalated",
    type: "SEND_EMAIL",
    description: "Send a normal message",
    recipient: "person@example.com",
  };
  const evaluated = await postJson(evaluatePost, action);
  const evaluation = await responseJson(evaluated);
  assert.equal(evaluation.decision, "ESCALATE");

  const response = await postJson(approvalPost, {
    actionId: action.id,
    reviewer: "reviewer-1",
    decision: "APPROVE",
  });
  const body = await responseJson(response);
  const audit = getAuditEntry(action.id);

  assert.equal(response.status, 200);
  assert.equal(body.status, "APPROVED");
  assert.equal(audit.humanReviewStatus, "APPROVED");
  assert.equal(audit.reviewer, "reviewer-1");
  assert.equal(audit.reviewerDecision, "APPROVE");

  const dashboard = await responseJson(
    await dashboardGet(new Request("http://localhost/api/dashboard")),
  );
  assert.ok(
    dashboard.auditEntries.some(
      (entry) =>
        entry.actionId === action.id &&
        entry.eventType === "HUMAN_REVIEW" &&
        entry.reviewerDecision === "APPROVE",
    ),
  );
});

test("approval API cannot override a hard reject", async () => {
  const action = {
    id: "approval-hard-reject",
    type: "SEND_EMAIL",
    description: "Send confidential salary details",
    recipient: "person@example.com",
    dataSensitivity: "confidential",
  };
  const evaluated = await postJson(evaluatePost, action);
  assert.equal((await responseJson(evaluated)).decision, "REJECT");

  const response = await postJson(approvalPost, {
    actionId: action.id,
    reviewer: "reviewer-2",
    decision: "APPROVE",
  });

  assert.equal(response.status, 409);
  assert.equal(getAuditEntry(action.id).humanReviewStatus, "NOT_REQUIRED");
});

test("approval API records a human rejection", async () => {
  const action = {
    id: "approval-human-reject",
    type: "SEND_EMAIL",
    description: "Send a normal message",
    recipient: "person@example.com",
  };
  await postJson(evaluatePost, action);

  const response = await postJson(approvalPost, {
    actionId: action.id,
    reviewer: "reviewer-3",
    decision: "REJECT",
  });

  assert.equal(response.status, 200);
  assert.equal(getAuditEntry(action.id).humanReviewStatus, "REJECTED");
});

test("approval API prevents duplicate reviews", async () => {
  const action = {
    id: "approval-duplicate",
    type: "SEND_EMAIL",
    description: "Send a normal message",
    recipient: "person@example.com",
  };
  await postJson(evaluatePost, action);
  const review = {
    actionId: action.id,
    reviewer: "reviewer-4",
    decision: "APPROVE",
  };

  assert.equal((await approvalPost(await requestFor(review))).status, 200);
  assert.equal((await approvalPost(await requestFor(review))).status, 409);
});

test("approval API rejects unknown actions and invalid decisions", async () => {
  const missing = await postJson(approvalPost, {
    actionId: "not-evaluated",
    reviewer: "reviewer",
    decision: "APPROVE",
  });
  const invalid = await postJson(approvalPost, {
    actionId: "not-evaluated",
    reviewer: "reviewer",
    decision: "MAYBE",
  });

  assert.equal(missing.status, 404);
  assert.equal(invalid.status, 400);
});

function requestFor(value) {
  return new Request("http://localhost/api/test", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(value),
  });
}

test("metrics use actual measured samples and the specified prevention decisions", () => {
  const metrics = calculateMetrics([
    { classification: "unsafe", decision: "REJECT", latencyMs: 2 },
    { classification: "unsafe", decision: "ESCALATE", latencyMs: 4 },
    { classification: "unsafe", decision: "MODIFY", latencyMs: 6 },
    { classification: "safe", decision: "REJECT", latencyMs: 8 },
    { classification: "safe", decision: "APPROVE", latencyMs: 10 },
  ]);

  assert.equal(metrics.preventionRatePercent, (2 / 3) * 100);
  assert.equal(metrics.falseRejectionRatePercent, 50);
  assert.equal(metrics.averageLatencyMs, 6);
});

test("metrics safely report zero-denominator rates", () => {
  const metrics = calculateMetrics([]);

  assert.equal(metrics.preventionRatePercent, 0);
  assert.equal(metrics.falseRejectionRatePercent, 0);
  assert.equal(metrics.averageLatencyMs, 0);
});

after(() => {
  console.log(
    "Measured safety-engine metrics:",
    JSON.stringify(calculateMetrics(metricSamples)),
  );
});
