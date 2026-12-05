import { Card } from "@/components/common/Card";
import { CardHeading } from "@/components/common/CardHeading";
import { Icon } from "@/components/common/Icon";
import type { ConnectionStatus, DataMode, NavPage, SensorReading } from "@/types";
import { formatRelativeTime } from "@/utils/formatters";

export function SystemConditionsCard({
  dataMode,
  connectionStatus,
  latestReading,
  alertCount,
  onNavigate,
}: {
  dataMode: DataMode;
  connectionStatus: ConnectionStatus;
  latestReading: SensorReading | null;
  alertCount: number;
  onNavigate: (page: NavPage) => void;
}) {
  const rows: { label: string; detail: string; tone: "green" | "amber" | "red" | "blue" | "neutral"; mark: string }[] =
    dataMode === "demo"
      ? [
          { label: "Demo data mode active", detail: "Using static sample dataset", tone: "amber", mark: "!" },
          { label: "Backend API bypassed", detail: "Switch to Live Mode to query FastAPI", tone: "neutral", mark: "·" },
          { label: "Hardware actuation simulated", detail: "Not connected to physical pump", tone: "amber", mark: "!" },
          { label: "Sample notifications", detail: `${alertCount} demo item(s)`, tone: "blue", mark: "i" },
        ]
      : [
          {
            label:
              connectionStatus === "backend_unavailable"
                ? "FastAPI backend unreachable"
                : "FastAPI backend connected",
            detail:
              connectionStatus === "backend_unavailable"
                ? "Check server process and CORS configuration"
                : "GET /health responding normally",
            tone: connectionStatus === "backend_unavailable" ? "red" : "green",
            mark: connectionStatus === "backend_unavailable" ? "!" : "✓",
          },
          {
            label:
              connectionStatus === "connected_live"
                ? "Soil moisture sensor fresh"
                : connectionStatus === "connected_stale"
                  ? "Soil moisture reading stale"
                  : "Soil moisture sensor unavailable",
            detail: latestReading
              ? `Last reading ${formatRelativeTime(latestReading.timestamp)}`
              : "Awaiting ESP32 POST to /api/sensors/readings",
            tone:
              connectionStatus === "connected_live"
                ? "green"
                : connectionStatus === "connected_stale"
                  ? "amber"
                  : "neutral",
            mark: connectionStatus === "connected_live" ? "✓" : "!",
          },
          {
            label: "Auxiliary & flow sensors",
            detail: "Temp, humidity, light, flow not connected in MVP",
            tone: "neutral",
            mark: "·",
          },
          {
            label: alertCount === 0 ? "No active system alerts" : `${alertCount} active alert${alertCount === 1 ? "" : "s"}`,
            detail: alertCount === 0 ? "Connection and freshness checks passed" : "Open Alerts to inspect details",
            tone: alertCount === 0 ? "green" : "amber",
            mark: alertCount === 0 ? "✓" : "!",
          },
        ];

  return (
    <Card className="conditions-card">
      <CardHeading
        title="System Conditions"
        eyebrow="STATUS SUMMARY"
        action={
          <button
            className="icon-button compact"
            aria-label="View alerts"
            onClick={() => onNavigate("Alerts")}
          >
            <Icon name="chevron" size={17} />
          </button>
        }
      />
      <div className="condition-list">
        {rows.map((row) => (
          <div className="condition" key={row.label}>
            <span className={`condition-icon ${row.tone}`}>
              <Icon name={row.tone === "blue" ? "droplet" : "activity"} size={16} />
            </span>
            <div>
              <strong>{row.label}</strong>
              <span>{row.detail}</span>
            </div>
            <span className={`condition-check tone-${row.tone}`}>{row.mark}</span>
          </div>
        ))}
      </div>
      <button className="text-button conditions-link" onClick={() => onNavigate("Alerts")}>
        View all alerts <Icon name="chevron" size={15} />
      </button>
    </Card>
  );
}
