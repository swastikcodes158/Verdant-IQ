import type { ReactNode } from "react";

export function CardHeading({
  title,
  eyebrow,
  action,
}: {
  title: string;
  eyebrow?: string;
  action?: ReactNode;
}) {
  return (
    <div className="card-heading">
      <div>
        {eyebrow && <div className="eyebrow">{eyebrow}</div>}
        <div className="card-title">{title}</div>
      </div>
      {action}
    </div>
  );
}
