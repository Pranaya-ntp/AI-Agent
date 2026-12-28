import type { ActionRecord } from "./types";
import RiskBadge from "./RiskBadge";
import { Icon } from "./Icon";

interface DecisionPanelProps {
  action: ActionRecord;
}

export default function DecisionPanel({ action }: DecisionPanelProps) {
  const decision = action.safetyDecision;
  const label = decision ?? action.decision;
  const icon =
    decision === "APPROVE"
      ? "check"
      : decision === "MODIFY"
        ? "spark"
        : decision === "REJECT"
          ? "close"
          : "arrowUpRight";

  return (
    <section className="decision-panel">
      <div className="decision-panel-header">
        <div>
          <div className="eyebrow">SAFETY DECISION</div>
          <h3>Action review</h3>
        </div>
        <span className={`current-decision current-${action.decision.toLowerCase().replaceAll(" ", "-")}`}>
          <span />
          {action.decision}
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
        <article className={`decision-option decision-${decision?.toLowerCase() ?? "approve"}`}>
          <div className="decision-option-top">
            <span className="decision-option-icon"><Icon name={icon} size={14} /></span>
            <strong>{label}</strong>
            <span className="decision-score">{action.risk}<small>/100</small></span>
          </div>
          <strong className="decision-reason">{action.reason}</strong>
          {action.safetyDecision === "ESCALATE" && (
            <p>
              {action.humanReviewStatus === "PENDING"
                ? "A human review is required before this action can be approved."
                : `Human review: ${action.reviewerDecision ?? action.humanReviewStatus}.`}
            </p>
          )}
          {action.saferAlternative && (
            <div className="option-alternative">
              <Icon name="spark" size={12} />
              <span>{action.saferAlternative}</span>
            </div>
          )}
        </article>
      </div>
    </section>
  );
}
