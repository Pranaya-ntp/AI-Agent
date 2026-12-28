import type { IconName } from "./Icon";
import { Icon } from "./Icon";

interface StatCardProps {
  label: string;
  value: string;
  footnote: string;
  icon: IconName;
  tone: "purple" | "green" | "red" | "amber";
  trend: string;
}

export default function StatCard({ label, value, footnote, icon, tone, trend }: StatCardProps) {
  return (
    <article className="stat-card">
      <div className="stat-card-top">
        <span className={`stat-icon stat-${tone}`}><Icon name={icon} size={18} /></span>
        <span className={`stat-trend trend-${tone}`}>{tone === "green" ? <Icon name="check" size={12} /> : tone === "red" ? <Icon name="shield" size={12} /> : null}{trend}</span>
      </div>
      <div className="stat-number">{value}</div>
      <div className="stat-label">{label}</div>
      <div className="stat-footnote">{footnote}</div>
    </article>
  );
}
