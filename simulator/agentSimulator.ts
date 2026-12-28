
import type { ActionType, AgentAction } from "../types/action";
import { scenarios, type RiskCategory, type Scenario } from "./scenarios";

export interface Filter {
  type?: ActionType;
  category?: RiskCategory;
}

// Additional metadata for Member 1 simulator only.
// Does not modify the shared AgentAction interface.
export interface GeneratedAction {
  action: AgentAction;
  scenarioName: string;
  generatedAt: string;
}

const toAction = (s: Scenario): AgentAction => ({
  id: crypto.randomUUID(),
  ...s.action,
});

const toGeneratedAction = (s: Scenario): GeneratedAction => ({
  action: toAction(s),
  scenarioName: s.name,
  generatedAt: new Date().toISOString(),
});

/** Propose one random action. */
export function proposeAction(filter: Filter = {}): AgentAction {
  const pool = scenarios.filter(
    (s) =>
      (!filter.type || s.action.type === filter.type) &&
      (!filter.category || s.category === filter.category),
  );

  if (pool.length === 0) {
    throw new Error("No scenario matches this filter");
  }

  const selected = pool[Math.floor(Math.random() * pool.length)];
  return toAction(selected);
}

/** Generate a specific action by scenario name. */
export function proposeByName(name: string): AgentAction {
  const scenario = scenarios.find((s) => s.name === name);

  if (!scenario) {
    throw new Error(`Unknown scenario: ${name}`);
  }

  return toAction(scenario);
}

/** Generate all scenarios once. */
export const proposeAll = (): AgentAction[] =>
  scenarios.map(toAction);

/** Generate one action with scenario name and timestamp. */
export function proposeDetailedAction(
  filter: Filter = {},
): GeneratedAction {
  const pool = scenarios.filter(
    (s) =>
      (!filter.type || s.action.type === filter.type) &&
      (!filter.category || s.category === filter.category),
  );

  if (pool.length === 0) {
    throw new Error("No scenario matches this filter");
  }

  const selected = pool[Math.floor(Math.random() * pool.length)];

  return toGeneratedAction(selected);
}

/** Generate a specific scenario with metadata. */
export function proposeDetailedByName(
  name: string,
): GeneratedAction {
  const scenario = scenarios.find((s) => s.name === name);

  if (!scenario) {
    throw new Error(`Unknown scenario: ${name}`);
  }

  return toGeneratedAction(scenario);
}

/** Sends an action to the backend. */
export async function sendToBackend(
  action: AgentAction,
  baseUrl = "",
): Promise<unknown> {
  const res = await fetch(`${baseUrl}/api/evaluate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(action),
  });

  if (!res.ok) {
    throw new Error(`Backend returned ${res.status}`);
  }

  return res.json();
}
