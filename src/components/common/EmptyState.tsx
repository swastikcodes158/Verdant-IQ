import type { ReactNode } from "react";
import { Icon, type IconName } from "./Icon";

export function EmptyState({
  icon = "sensor",
  title,
  description,
  action,
  compact = false,
}: {
  icon?: IconName;
  title: string;
  description: string;
  action?: ReactNode;
  compact?: boolean;
}) {
  return (
    <div className={`empty-state ${compact ? "compact" : ""}`}>
      <div className="empty-state-icon">
        <Icon name={icon} size={compact ? 20 : 24} />
      </div>
      <div className="empty-state-title">{title}</div>
      <p className="empty-state-copy">{description}</p>
      {action && <div className="empty-state-action">{action}</div>}
    </div>
  );
}
