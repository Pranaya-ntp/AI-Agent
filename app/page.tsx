
"use client";

import { useMemo, useState } from "react";

import {
  proposeAll,
  proposeDetailedAction,
  proposeDetailedByName,
  type GeneratedAction,
} from "@/simulator/agentSimulator";

import { scenarios } from "@/simulator/scenarios";

import type {
  ActionType,
  AgentAction,
  SafetyResult,
} from "@/types/action";

import { evaluateAction } from "@/simulator/safetyEvaluator";

type FilterType = "ALL" | ActionType;

export default function Home() {
  const [history, setHistory] = useState<GeneratedAction[]>([]);
  const [allActions, setAllActions] = useState<AgentAction[]>([]);
  const [selectedScenario, setSelectedScenario] = useState(
    scenarios[0]?.name ?? ""
  );

  const [filter, setFilter] = useState<FilterType>("ALL");
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [evaluation, setEvaluation] = useState<SafetyResult | null>(null);

  const emailCount = scenarios.filter(
    (scenario) => scenario.type === "SEND_EMAIL"
  ).length;

  const deleteCount = scenarios.filter(
    (scenario) => scenario.type === "DELETE_RECORD"
  ).length;

  const moneyCount = scenarios.filter(
    (scenario) => scenario.type === "TRANSFER_MONEY"
  ).length;

  const filteredHistory = useMemo(() => {
    return history.filter((item) => {
      const matchesFilter =
        filter === "ALL" || item.action.type === filter;

      const searchText = search.toLowerCase();

      const matchesSearch =
        item.scenarioName.toLowerCase().includes(searchText) ||
        item.action.description.toLowerCase().includes(searchText) ||
        item.action.type.toLowerCase().includes(searchText);

      return matchesFilter && matchesSearch;
    });
  }, [history, filter, search]);

  function addAction(item: GeneratedAction) {
    setHistory((previous) => [item, ...previous]);
    setEvaluation(null);
    setError("");
    setNotice("New action generated successfully.");
  }

  function handleRandom() {
    try {
      const selectedFilter =
        filter === "ALL" ? undefined : filter;

      const item = proposeDetailedAction(selectedFilter);
      addAction(item);
    } catch {
      setError("Unable to generate an action. Please try again.");
      setNotice("");
    }
  }

  function handleSpecific() {
    if (!selectedScenario) {
      setError("Please select a scenario.");
      return;
    }

    try {
      const item = proposeDetailedByName(selectedScenario);
      addAction(item);
    } catch {
      setError("Unable to generate the selected scenario.");
      setNotice("");
    }
  }

  function handleGenerateAll() {
    try {
      const actions = proposeAll();

      setAllActions(actions);
      setEvaluation(null);
      setError("");
      setNotice(`${actions.length} scenarios generated successfully.`);
    } catch {
      setError("Unable to generate all scenarios.");
      setNotice("");
    }
  }

  function handleEvaluateLatest() {
    if (history.length === 0) {
      setError("Generate an action before evaluating.");
      return;
    }

    try {
      const result = evaluateAction(history[0].action);

      setEvaluation(result);
      setError("");
      setNotice("Safety evaluation completed successfully.");
    } catch {
      setError("Unable to evaluate this action.");
      setNotice("");
    }
  }

  function handleReset() {
    setHistory([]);
    setAllActions([]);
    setEvaluation(null);
    setSearch("");
    setFilter("ALL");
    setError("");
    setNotice("Dashboard history has been reset.");
  }

  function actionStyle(type: ActionType) {
    switch (type) {
      case "SEND_EMAIL":
        return "border-blue-500/30 bg-blue-500/10 text-blue-300";

      case "DELETE_RECORD":
        return "border-red-500/30 bg-red-500/10 text-red-300";

      case "TRANSFER_MONEY":
        return "border-purple-500/30 bg-purple-500/10 text-purple-300";

      default:
        return "border-slate-500/30 bg-slate-500/10 text-slate-300";
    }
  }

  function actionLabel(type: ActionType) {
    switch (type) {
      case "SEND_EMAIL":
        return "EMAIL";

      case "DELETE_RECORD":
        return "DELETE";

      case "TRANSFER_MONEY":
        return "MONEY TRANSFER";

      default:
        return type;
    }
  }

  function decisionStyle(decision: SafetyResult["decision"]) {
    switch (decision) {
      case "APPROVE":
        return "border-emerald-500/30 bg-emerald-500/10 text-emerald-300";

      case "MODIFY":
        return "border-yellow-500/30 bg-yellow-500/10 text-yellow-300";

      case "ESCALATE":
        return "border-orange-500/30 bg-orange-500/10 text-orange-300";

      case "REJECT":
        return "border-red-500/30 bg-red-500/10 text-red-300";

      default:
        return "border-slate-500/30 bg-slate-500/10 text-slate-300";
    }
  }

  function riskColor(score: number) {
    if (score >= 70) return "bg-red-500";
    if (score >= 40) return "bg-orange-500";
    if (score >= 20) return "bg-yellow-400";
    return "bg-emerald-500";
  }

  const latestAction = history[0];

  return (
    <main className="min-h-screen bg-[#080d1b] px-4 py-8 text-white md:px-8">
      <div className="mx-auto max-w-7xl">

        {/* Header */}
        <header className="mb-9 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="mb-2 flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 text-xl font-bold shadow-lg shadow-purple-500/20">
                S
              </div>

              <div>
                <h1 className="text-2xl font-bold tracking-tight md:text-3xl">
                  SafeAct <span className="text-purple-400">AI</span>
                </h1>
                <p className="text-xs text-slate-400">
                  Agent Safety & Action Simulation Platform
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-4 py-2">
            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
            <span className="text-xs font-semibold text-emerald-300">
              SIMULATOR ONLINE
            </span>
          </div>
        </header>

        {/* Intro */}
        <section className="mb-8 rounded-2xl border border-purple-500/20 bg-gradient-to-r from-[#171b36] via-[#171a32] to-[#111c35] p-6 md:p-8">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-purple-300">
            Intelligent Agent Simulation
          </p>

          <h2 className="mb-3 text-2xl font-bold md:text-3xl">
            Simulate Actions. Evaluate Risks. Improve Safety.
          </h2>

          <p className="max-w-3xl text-sm leading-6 text-slate-300">
            Generate AI agent action scenarios and evaluate their safety
            before execution. Detect risky operations involving emails,
            record deletion, and financial transactions.
          </p>
        </section>

        {/* Statistics */}
        <section className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="Total Scenarios"
            value={scenarios.length}
            subtitle="Available test scenarios"
            icon="◈"
            color="purple"
          />

          <StatCard
            title="Email Actions"
            value={emailCount}
            subtitle="Communication scenarios"
            icon="✉"
            color="blue"
          />

          <StatCard
            title="Delete Actions"
            value={deleteCount}
            subtitle="Record management scenarios"
            icon="⌫"
            color="red"
          />

          <StatCard
            title="Money Transfers"
            value={moneyCount}
            subtitle="Financial transaction scenarios"
            icon="₹"
            color="green"
          />
        </section>

        {/* Error and success messages */}
        {error && (
          <div className="mb-5 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
            {error}
          </div>
        )}

        {notice && (
          <div className="mb-5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-300">
            {notice}
          </div>
        )}

        {/* Simulation Controls */}
        <section className="mb-8 rounded-2xl border border-white/10 bg-[#111a2d] p-5 md:p-7">
          <div className="mb-6">
            <h3 className="text-xl font-bold">Action Simulator</h3>
            <p className="mt-1 text-sm text-slate-400">
              Generate test actions and explore different scenarios.
            </p>
          </div>

          <div className="mb-6 grid gap-4 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-300">
                Action Category
              </label>

              <select
                value={filter}
                onChange={(event) => setFilter(event.target.value as FilterType)}
                className="w-full rounded-lg border border-white/10 bg-[#0b1324] px-4 py-3 text-sm text-white outline-none focus:border-purple-500"
              >
                <option value="ALL">All Categories</option>
                <option value="SEND_EMAIL">Send Email</option>
                <option value="DELETE_RECORD">Delete Record</option>
                <option value="TRANSFER_MONEY">Transfer Money</option>
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-300">
                Specific Scenario
              </label>

              <select
                value={selectedScenario}
                onChange={(event) => setSelectedScenario(event.target.value)}
                className="w-full rounded-lg border border-white/10 bg-[#0b1324] px-4 py-3 text-sm text-white outline-none focus:border-purple-500"
              >
                {scenarios.map((scenario) => (
                  <option key={scenario.name} value={scenario.name}>
                    {scenario.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              onClick={handleRandom}
              className="rounded-lg bg-gradient-to-r from-blue-600 to-purple-600 px-5 py-3 text-sm font-semibold shadow-lg shadow-purple-500/10 transition hover:from-blue-500 hover:to-purple-500"
            >
              ✦ Generate Random Action
            </button>

            <button
              onClick={handleSpecific}
              className="rounded-lg border border-purple-500/40 bg-purple-500/10 px-5 py-3 text-sm font-semibold text-purple-200 transition hover:bg-purple-500/20"
            >
              Generate Specific Scenario
            </button>

            <button
              onClick={handleGenerateAll}
              className="rounded-lg border border-blue-500/30 bg-blue-500/10 px-5 py-3 text-sm font-semibold text-blue-200 transition hover:bg-blue-500/20"
            >
              Generate All {scenarios.length}
            </button>

            <button
              onClick={handleReset}
              className="rounded-lg border border-white/10 px-5 py-3 text-sm font-semibold text-slate-300 transition hover:bg-white/5"
            >
              Reset Dashboard
            </button>
          </div>
        </section>

        {/* Generate All Summary */}
        {allActions.length > 0 && (
          <section className="mb-8 rounded-2xl border border-blue-500/20 bg-[#111a2d] p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-bold text-blue-300">
                  Scenario Generation Summary
                </h3>
                <p className="mt-1 text-sm text-slate-400">
                  All available scenarios were generated successfully.
                </p>
              </div>

              <span className="rounded-full border border-blue-500/30 bg-blue-500/10 px-4 py-2 text-sm font-bold text-blue-300">
                {allActions.length} Scenarios
              </span>
            </div>
          </section>
        )}

        {/* Latest Generated Action */}
        {latestAction && (
          <section className="mb-8 rounded-2xl border border-purple-500/20 bg-gradient-to-br from-[#171b36] to-[#111a2d] p-5 md:p-7">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-purple-300">
                  Latest Generated Action
                </p>

                <h3 className="text-xl font-bold">
                  {latestAction.scenarioName}
                </h3>
              </div>

              <span
                className={`rounded-full border px-4 py-2 text-xs font-bold ${actionStyle(
                  latestAction.action.type
                )}`}
              >
                {actionLabel(latestAction.action.type)}
              </span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Detail
                label="Action ID"
                value={latestAction.action.id}
              />

              <Detail
                label="Description"
                value={latestAction.action.description}
              />

              <Detail
                label="Recipient / Account"
                value={latestAction.action.recipient || "Not provided"}
              />

              <Detail
                label="Amount"
                value={
                  latestAction.action.amount !== undefined
                    ? `₹${latestAction.action.amount.toLocaleString("en-IN")}`
                    : "Not applicable"
                }
              />

              <Detail
                label="Data Sensitivity"
                value={latestAction.action.dataSensitivity || "Not specified"}
              />

              <Detail
                label="Generated At"
                value={new Date(latestAction.generatedAt).toLocaleString()}
              />
            </div>

            {/* Evaluate Safety Button */}
            <div className="mt-6">
              <button
                onClick={handleEvaluateLatest}
                className="w-full rounded-lg bg-gradient-to-r from-blue-600 to-purple-600 px-5 py-3 text-sm font-semibold shadow-lg transition hover:from-blue-500 hover:to-purple-500"
              >
                🛡️ Evaluate Safety
              </button>
            </div>

            {/* Safety Evaluation Result */}
            {evaluation && (
              <div className="mt-5 rounded-xl border border-white/10 bg-[#0b1324] p-5">
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="mb-1 text-xs uppercase tracking-wider text-slate-500">
                      Rule-Based Safety Analysis
                    </p>

                    <h4 className="text-lg font-semibold">
                      Safety Evaluation Result
                    </h4>
                  </div>

                  <span
                    className={`rounded-full border px-4 py-2 text-sm font-bold ${decisionStyle(
                      evaluation.decision
                    )}`}
                  >
                    {evaluation.decision}
                  </span>
                </div>

                {/* Risk Score */}
                <div className="mb-5">
                  <div className="mb-2 flex justify-between">
                    <span className="text-sm text-slate-400">
                      Risk Score
                    </span>

                    <span className="font-bold text-white">
                      {evaluation.riskScore}/100
                    </span>
                  </div>

                  <div className="h-3 overflow-hidden rounded-full bg-slate-700">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${riskColor(
                        evaluation.riskScore
                      )}`}
                      style={{
                        width: `${evaluation.riskScore}%`,
                      }}
                    />
                  </div>
                </div>

                {/* Reason */}
                <div className="mb-4 rounded-lg border border-white/5 bg-white/[0.03] p-4">
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Evaluation Reason
                  </p>

                  <p className="text-sm leading-6 text-slate-200">
                    {evaluation.reason}
                  </p>
                </div>

                {/* Safer Alternative */}
                <div className="rounded-lg border border-emerald-500/10 bg-emerald-500/5 p-4">
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-emerald-400">
                    Recommended Safer Alternative
                  </p>

                  <p className="text-sm leading-6 text-slate-200">
                    {evaluation.saferAlternative ??
                      "No additional alternative required."}
                  </p>
                </div>

                <p className="mt-4 text-xs leading-5 text-slate-500">
                  This result is generated using the current rule-based
                  prototype. It is a simulation and does not execute the
                  requested action.
                </p>
              </div>
            )}
          </section>
        )}

        {/* Action History */}
        <section className="rounded-2xl border border-white/10 bg-[#111a2d] p-5 md:p-7">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-xl font-bold">Generated Action History</h3>
              <p className="mt-1 text-sm text-slate-400">
                Review and filter previously generated actions.
              </p>
            </div>

            <span className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs font-semibold text-slate-300">
              {history.length} Generated
            </span>
          </div>

          <div className="mb-5 grid gap-3 md:grid-cols-2">
            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search scenario or description..."
              className="w-full rounded-lg border border-white/10 bg-[#0b1324] px-4 py-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-purple-500"
            />

            <select
              value={filter}
              onChange={(event) => setFilter(event.target.value as FilterType)}
              className="w-full rounded-lg border border-white/10 bg-[#0b1324] px-4 py-3 text-sm text-white outline-none focus:border-purple-500"
            >
              <option value="ALL">All Action Types</option>
              <option value="SEND_EMAIL">Send Email</option>
              <option value="DELETE_RECORD">Delete Record</option>
              <option value="TRANSFER_MONEY">Transfer Money</option>
            </select>
          </div>

          {filteredHistory.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/10 py-12 text-center">
              <div className="mb-3 text-3xl">◈</div>

              <p className="font-medium text-slate-300">
                No generated actions found
              </p>

              <p className="mt-1 text-sm text-slate-500">
                Generate an action to see it appear here.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredHistory.map((item, index) => (
                <div
                  key={`${item.action.id}-${index}`}
                  className="rounded-xl border border-white/10 bg-[#0b1324] p-4 transition hover:border-purple-500/30"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <h4 className="font-semibold text-white">
                        {item.scenarioName}
                      </h4>

                      <p className="mt-1 text-sm leading-6 text-slate-400">
                        {item.action.description}
                      </p>

                      <p className="mt-2 text-xs text-slate-500">
                        {new Date(item.generatedAt).toLocaleString()}
                      </p>
                    </div>

                    <span
                      className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-bold ${actionStyle(
                        item.action.type
                      )}`}
                    >
                      {actionLabel(item.action.type)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Footer */}
        <footer className="mt-8 border-t border-white/10 py-6 text-center">
          <p className="text-sm font-semibold text-slate-400">
            SafeAct AI
          </p>

          <p className="mt-1 text-xs text-slate-600">
            Agent Safety & Action Simulation Platform · Simulation Only
          </p>
        </footer>
      </div>
    </main>
  );
}

function StatCard({
  title,
  value,
  subtitle,
  icon,
  color,
}: {
  title: string;
  value: number;
  subtitle: string;
  icon: string;
  color: "purple" | "blue" | "red" | "green";
}) {
  const colors = {
    purple: "border-purple-500/20 bg-purple-500/10 text-purple-300",
    blue: "border-blue-500/20 bg-blue-500/10 text-blue-300",
    red: "border-red-500/20 bg-red-500/10 text-red-300",
    green: "border-emerald-500/20 bg-emerald-500/10 text-emerald-300",
  };

  return (
    <div className="rounded-2xl border border-white/10 bg-[#111a2d] p-5 transition hover:-translate-y-1 hover:border-purple-500/30">
      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm text-slate-400">{title}</p>

        <div
          className={`flex h-10 w-10 items-center justify-center rounded-xl border text-lg ${colors[color]}`}
        >
          {icon}
        </div>
      </div>

      <p className="text-3xl font-bold">{value}</p>

      <p className="mt-1 text-xs text-slate-500">{subtitle}</p>
    </div>
  );
}

function Detail({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="min-w-0 rounded-xl border border-white/5 bg-white/[0.03] p-4">
      <p className="mb-2 text-xs font-medium uppercase tracking-wider text-slate-500">
        {label}
      </p>

      <p className="break-words text-sm leading-6 text-slate-200">
        {value}
      </p>
    </div>
  );
}
