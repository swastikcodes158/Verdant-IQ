import { Card } from "@/components/common/Card";
import { Icon } from "@/components/common/Icon";
import { StatusPill, type PillTone } from "@/components/common/StatusPill";
import type { ConnectionStatus, DataMode, Plant, SensorReading } from "@/types";
import { formatDateTime, formatMoisture, formatRelativeTime } from "@/utils/formatters";
import { getMoistureStatus } from "@/utils/moistureLogic";

export function PlantStatusCard({
  plant,
  moisture,
  preferredRange,
  threshold,
  connectionStatus,
  dataMode,
  latestReading,
}: {
  plant: Plant;
  moisture: number | null;
  preferredRange: [number, number];
  threshold: number;
  connectionStatus: ConnectionStatus;
  dataMode: DataMode;
  latestReading: SensorReading | null;
}) {
  const moistureStatus = getMoistureStatus(moisture, preferredRange, threshold, connectionStatus);

  const summary = (() => {
    if (dataMode === "demo") {
      return {
        title: `${plant.name} · Sample dataset`,
        pill: "DEMO MODE",
        tone: "amber" as PillTone,
        description:
          "Displaying simulated sample moisture readings for UI evaluation. Switch to Live Mode to inspect physical ESP32 sensor telemetry.",
      };
    }

    switch (connectionStatus) {
      case "backend_unavailable":
        return {
          title: `${plant.name} · Backend unreachable`,
          pill: "OFFLINE",
          tone: "red" as PillTone,
          description:
            "Cannot reach the FastAPI backend. Live sensor status cannot be verified until connectivity is restored.",
        };
      case "sensor_unavailable":
        return {
          title: `${plant.name} · Awaiting sensor reading`,
          pill: "NO READING",
          tone: "amber" as PillTone,
          description:
            "Backend API is reachable, but no capacitive soil moisture reading has been stored for this plant yet.",
        };
      case "connected_stale":
        return {
          title: `${plant.name} · Soil reading is stale`,
          pill: "STALE DATA",
          tone: "amber" as PillTone,
          description: `Last reading (${formatMoisture(moisture)}%) was recorded ${formatRelativeTime(latestReading?.timestamp)}. Check ESP32 power and Wi-Fi publishing.`,
        };
      case "connected_live":
      default:
        return {
          title:
            moisture !== null && moisture < threshold
              ? `${plant.name} · Moisture below threshold`
              : `${plant.name} · Soil sensor active`,
          pill: moistureStatus.label.toUpperCase(),
          tone: moistureStatus.tone,
          description: `Monitoring soil moisture only via ${plant.sensorLabel}. Overall biological plant health is not scored without validated multi-factor metrics.`,
        };
    }
  })();

  return (
    <Card className="plant-status-card">
      <div className="status-visual">
        <div className="status-rings">
          <Icon name="leaf" size={32} />
        </div>
      </div>
      <div className="status-copy">
        <div className="eyebrow">
          PLANT STATUS · ID #{plant.numericId} · {plant.location}
        </div>
        <div className="status-title-row">
          <div className="status-title">{summary.title}</div>
          <StatusPill tone={summary.tone}>{summary.pill}</StatusPill>
        </div>
        <p>{summary.description}</p>
        <div className="status-meta-row">
          <span>
            Latest moisture:{" "}
            <strong>{moisture !== null ? `${formatMoisture(moisture)}%` : "Unavailable"}</strong>
          </span>
          <span>
            Last updated:{" "}
            <strong>
              {dataMode === "demo"
                ? "Simulated"
                : latestReading
                  ? `${formatRelativeTime(latestReading.timestamp)} (${formatDateTime(latestReading.timestamp)})`
                  : "No reading"}
            </strong>
          </span>
        </div>
      </div>
      <div className="status-score">
        <div className="score-circle">
          <span className="score-value na-value">Not calculated</span>
        </div>
        <div className="score-label">Health score (MVP)</div>
      </div>
    </Card>
  );
}
