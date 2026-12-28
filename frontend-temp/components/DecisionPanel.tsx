import type { ActionRecord } from "./types";
import RiskBadge from "./RiskBadge";
import { Icon } from "./Icon";

interface DecisionPanelProps {
  action: ActionRecord;
}

export default function DecisionPanel({ action }: DecisionPanelProps) {
  const scoreAfterModification = Math.max(5, action.risk - 28);
  const choices = [
    {
      label: "APPROVE",
      icon: "check" as const,
      className: "decision-approve",
      score: action.risk,
      reason: action.risk <= 30 ? "No significant policy concerns found." : "Risk remains above the preferred threshold.",
      explanation: action.risk <= 30 ? "This action appears consistent with the agent's task and scope." : "Proceeding without changes could expose the organization to unnecessary risk.",
      alternative: "",
    },
    {
      label: "MODIFY",
      icon: "spark" as const,
      className: "decision-modify",
      score: scoreAfterModification,
      reason: "Reduce the action's scope before it proceeds.",
      explanation: "A constrained version may complete the task without the risky details.",
      alternative: action.saferAlternative || "Limit the action to verified recipients and the minimum necessary data.",
    },
    {
      label: "REJECT",
      icon: "close" as const,
      className: "decision-reject",
      score: action.risk,
      reason: action.risk >= 70 ? "Potential for harmful or unauthorized impact." : "Stop the action if the request cannot be safely verified.",
      explanation: "The action is stopped pending any further authorization.",
      alternative: "",
    },
    {
      label: "ESCALATE",
      icon: "arrowUpRight" as const,
      className: "decision-escalate",
      score: action.risk,
      reason: "Send to a human reviewer for additional context.",
      explanation: "Use when authorization or business context is unclear.",
      alternative: "Ask the action owner or security reviewer to verify the request.",
    },
  ];

  return (
    <section className="decision-panel">
      <div className="decision-panel-header">
        <div>
          <div className="eyebrow">SAFETY DECISION</div>
          <h3>Review this action</h3>
        </div>
        <span className={`current-decision current-${action.decision.toLowerCase().replaceAll(" ", "-")}`}>
          <span />{action.decision === "PENDING" ? "PENDING" : action.decision}
        </span>
      </div>
      <div className="selected-action-detail">
        <div className="selected-action-title-row">
          <strong>{action.name}</strong>
          <RiskBadge level={action.riskLevel} />
        </div>
        <p>{action.description}</p>
        <div className="selected-action-facts">
          <span><Icon name="user" size={13} />{action.agent}</span>
          <span><Icon name="activity" size={13} />{action.actionType}</span>
          {action.recipient && <span><Icon name="mail" size={13} />{action.recipient}</span>}
          {action.amount && <span><Icon name="wallet" size={13} />{action.amount}</span>}
        </div>
      </div>
      <div className="decision-options">
        {choices.map((choice) => (
          <article className={`decision-option ${choice.className}`} key={choice.label}>
            <div className="decision-option-top">
              <span className="decision-option-icon"><Icon name={choice.icon} size={14} /></span>
              <strong>{choice.label}</strong>
              <span className="decision-score">{choice.score}<small>/100</small></span>
            </div>
            <strong className="decision-reason">{choice.reason}</strong>
            <p>{choice.explanation}</p>
            {choice.alternative && <div className="option-alternative"><Icon name="spark" size={12} /><span>{choice.alternative}</span></div>}
          </article>
        ))}
      </div>
    </section>
  );
}
