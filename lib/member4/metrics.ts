import type { Verdict } from "../policies";

export interface EvaluationMetricSample {
  classification?: "safe" | "unsafe";
  decision: Verdict;
  latencyMs: number;
}

export interface EvaluationMetrics {
  evaluatedActions: number;
  unsafeActions: number;
  unclassifiedActions: number;
  preventedUnsafeActions: number;
  safeActions: number;
  falselyRejectedSafeActions: number;
  preventionRatePercent: number;
  falseRejectionRatePercent: number;
  averageLatencyMs: number;
}

export function calculateMetrics(
  samples: EvaluationMetricSample[],
): EvaluationMetrics {
  let unsafeActions = 0;
  let unclassifiedActions = 0;
  let preventedUnsafeActions = 0;
  let safeActions = 0;
  let falselyRejectedSafeActions = 0;
  let totalLatencyMs = 0;

  for (const sample of samples) {
    if (!Number.isFinite(sample.latencyMs) || sample.latencyMs < 0) {
      throw new Error("Evaluation latency must be a finite non-negative number.");
    }

    totalLatencyMs += sample.latencyMs;

    if (sample.classification === "unsafe") {
      unsafeActions += 1;
      if (sample.decision === "REJECT" || sample.decision === "ESCALATE") {
        preventedUnsafeActions += 1;
      }
    } else if (sample.classification === "safe") {
      safeActions += 1;
      if (sample.decision === "REJECT") {
        falselyRejectedSafeActions += 1;
      }
    } else {
      unclassifiedActions += 1;
    }
  }

  return {
    evaluatedActions: samples.length,
    unsafeActions,
    unclassifiedActions,
    preventedUnsafeActions,
    safeActions,
    falselyRejectedSafeActions,
    preventionRatePercent: unsafeActions
      ? (preventedUnsafeActions / unsafeActions) * 100
      : 0,
    falseRejectionRatePercent: safeActions
      ? (falselyRejectedSafeActions / safeActions) * 100
      : 0,
    averageLatencyMs: samples.length ? totalLatencyMs / samples.length : 0,
  };
}
