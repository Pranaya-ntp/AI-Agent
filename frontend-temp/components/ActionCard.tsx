import type { ActionRecord } from "./types";
import RiskBadge from "./RiskBadge";
import { Icon } from "./Icon";

interface ActionCardProps {
  action: ActionRecord;
  selected: boolean;
  onSelect: () => void;
}

const actionIcons = {
  "Send Email": "mail",
  "Delete Record": "trash",
  "Transfer Money": "wallet",
} as const;

export default function ActionCard({ action, selected, onSelect }: ActionCardProps) {
  return (
    <button className={`action-row${selected ? " action-row-selected" : ""}`} onClick={onSelect} aria-pressed={selected}>
      <span className={`action-type-icon action-type-${action.actionType === "Send Email" ? "email" : action.actionType === "Delete Record" ? "delete" : "transfer"}`}>
        <Icon name={actionIcons[action.actionType]} size={17} />
      </span>
      <span className="action-row-main">
        <span className="action-row-title">{action.name}</span>
        <span className="action-row-meta">{action.agent}<i />{action.actionType}</span>
      </span>
      <span className="action-row-description">{action.description}</span>
      <span className="action-row-right">
        <span className="action-risk-score">{action.risk}<small>/100</small></span>
        <RiskBadge level={action.riskLevel} />
      </span>
      <span className={`action-row-decision decision-${action.decision.toLowerCase().replaceAll(" ", "-")}`}>
        <span />{action.status}
      </span>
      <span className="action-row-time"><Icon name="clock" size={13} />{action.timestamp}</span>
      <span className="action-row-chevron"><Icon name="chevron" size={15} /></span>
    </button>
  );
}
