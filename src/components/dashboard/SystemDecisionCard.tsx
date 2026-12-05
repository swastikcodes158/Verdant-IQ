import { Card } from "@/components/common/Card";
import { CardHeading } from "@/components/common/CardHeading";
import { Icon } from "@/components/common/Icon";
import { StatusPill } from "@/components/common/StatusPill";
import type {
  ConnectionStatus,
  DataMode,
  IrrigationRecommendation,
  NavPage,
  SensorHistoryPoint,
} from "@/types";
import { formatMoisture, formatRelativeTime } from "@/utils/formatters";

export function SystemDecisionCard({
  recommendation,
  connectionStatus,
  dataMode,
  moisture,
  preferredRange,
  history,
  onNavigate,
}: {
  recommendation: IrrigationRecommendation;
  connectionStatus: ConnectionStatus;
  dataMode: DataMode;
  moisture: number | null;
  preferredRange: [number, number];
  history: SensorHistoryPoint[];
  onNavigate: (page: NavPage) => void;
}) {
  const bannerTone =
    recommendation.status === "recommended"
      ? "amber"
      : recommendation.status === "not_required"
        ? "green"
        : "neutral";

  const bannerIcon =
    recommendation.status === "not_required"
      ? "✓"
      : recommendation.status === "recommended"
        ? "!"
        : "–";

  const reasons: { label: string; detail: string; active: boolean }[] = [
    {
      label: "Threshold-based rule evaluation",
      detail:
        moisture !== null && recommendation.status !== "unavailable"
          ? `${formatMoisture(moisture)}% compared against ${recommendation.threshold}% threshold (Preferred ${preferredRange[0]}–${preferredRange[1]}%)`
          : `Requires fresh soil moisture reading to compare with ${recommendation.threshold}% threshold`,
      active: recommendation.status !== "unavailable",
    },
    {
      label: "Data freshness verification",
      detail:
        dataMode === "demo"
          ? "Using simulated demo dataset"
          : connectionStatus === "connected_live"
            ? `Latest reading verified fresh (${formatRelativeTime(recommendation.evaluatedAt)})`
            : connectionStatus === "connected_stale"
              ? "Reading is stale; recommendation withheld to avoid acting on outdated data"
              : "No fresh sensor reading available",
      active: connectionStatus === "connected_live" || dataMode === "demo",
    },
    {
      label: "Active sensor scope",
      detail:
        dataMode === "demo"
          ? "Simulated multi-sensor demo preset"
          : "1 active sensor: Capacitive soil moisture (Temp/Humidity/Light/Flow not connected)",
      active: connectionStatus === "connected_live",
    },
    {
      label: "Historical trend coverage",
      detail:
        history.length > 0
          ? `${history.length} timestamped readings loaded from ${dataMode === "demo" ? "demo data" : "backend"}`
          : "No historical readings recorded yet",
      active: history.length > 0,
    },
    {
      label: "Logic transparency",
      detail: "Deterministic threshold rule (not ML or trained adaptive model)",
      active: true,
    },
  ];

  return (
    <Card className="decision-card">
      <CardHeading
        eyebrow="RULE-BASED LOGIC (THRESHOLD)"
        title="Irrigation Recommendation"
        action={
          <StatusPill tone="neutral">THRESHOLD RULE</StatusPill>
        }
      />

      <div className={`decision-banner banner-${bannerTone}`}>
        <span className="decision-check">{bannerIcon}</span>
        <div>
          <strong>{recommendation.headline}</strong>
          <span>{recommendation.reason}</span>
        </div>
      </div>

      <div className="reason-list">
        {reasons.map((item) => (
          <div className="reason" key={item.label}>
            <span className={`reason-check ${item.active ? "" : "muted-check"}`}>
              {item.active ? "✓" : "·"}
            </span>
            <div>
              <strong>{item.label}</strong>
              <span>{item.detail}</span>
            </div>
          </div>
        ))}
      </div>

      <button className="text-button decision-link" onClick={() => onNavigate("Irrigation")}>
        Configure threshold &amp; rules <Icon name="chevron" size={15} />
      </button>
    </Card>
  );
}
