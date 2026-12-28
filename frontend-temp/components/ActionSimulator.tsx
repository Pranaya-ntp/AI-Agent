"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  proposeDetailedAction,
  proposeDetailedByName,
} from "@project/simulator/agentSimulator";
import { scenarios } from "@project/simulator/scenarios";
import { Icon } from "./Icon";
import { useWorkspace } from "./WorkspaceProvider";

export default function ActionSimulator() {
  const router = useRouter();
  const { evaluateProposedAction, isWorking, selectAction } = useWorkspace();
  const [scenarioName, setScenarioName] = useState(scenarios[0]?.name ?? "");
  const [notice, setNotice] = useState("");

  async function runScenario(random: boolean) {
    setNotice("");
    try {
      const generated = random
        ? proposeDetailedAction()
        : proposeDetailedByName(scenarioName);
      await evaluateProposedAction(generated.action);
      selectAction(generated.action.id);
      setNotice(`${generated.scenarioName} was evaluated by the safety engine.`);
      router.push("/pending-actions");
    } catch (error) {
      setNotice(
        error instanceof Error ? error.message : "Could not evaluate the action.",
      );
    }
  }

  return (
    <section className="simulator-card" aria-label="Action examples">
      <div>
        <p className="eyebrow">ACTION REVIEW</p>
        <h2>New action</h2>
        <p>Choose an example to review against workspace policies.</p>
      </div>
      <label className="simulator-select">
        <span>Example action</span>
        <select
          value={scenarioName}
          onChange={(event) => setScenarioName(event.target.value)}
          aria-label="Choose an example action"
        >
          {scenarios.map((scenario) => (
            <option key={scenario.name} value={scenario.name}>
              {scenario.name}
            </option>
          ))}
        </select>
      </label>
      <div className="simulator-actions">
        <button
          className="primary-link-button"
          disabled={isWorking || !scenarioName}
          onClick={() => void runScenario(false)}
        >
          <Icon name="bolt" size={15} />
          {isWorking ? "Reviewing…" : "Review action"}
        </button>
        <button
          className="outline-button"
          disabled={isWorking}
          onClick={() => void runScenario(true)}
        >
          Random example
        </button>
      </div>
      {notice && <p className="simulator-notice" role="status">{notice}</p>}
    </section>
  );
}
