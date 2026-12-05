import { Card } from "@/components/common/Card";
import { CardHeading } from "@/components/common/CardHeading";
import { Icon } from "@/components/common/Icon";
import { MoistureChart } from "@/components/sensors/MoistureChart";
import type {
  ConnectionStatus,
  DataMode,
  DryingAnalysis,
  IrrigationEvent,
  SensorHistoryPoint,
} from "@/types";
import { formatMoisture } from "@/utils/formatters";

export function MoistureTrendCard({
  dataMode,
  connectionStatus,
  moisture,
  preferredRange,
  threshold,
  history,
  events,
  analysis,
}: {
  dataMode: DataMode;
  connectionStatus: ConnectionStatus;
  moisture: number | null;
  preferredRange: [number, number];
  threshold: number;
  history: SensorHistoryPoint[];
  events: IrrigationEvent[];
  analysis: DryingAnalysis;
}) {
  const emptyTitle =
    connectionStatus === "backend_unavailable"
      ? "History unavailable while backend is offline"
      : "No historical moisture readings yet";
  const emptyDescription =
    connectionStatus === "backend_unavailable"
      ? "Connect to the FastAPI backend to load historical readings from SQLite."
      : "Historical points will appear here once GET /api/sensors/history returns timestamped ESP32 readings.";

  return (
    <Card className="trend-card">
      <CardHeading
        eyebrow={dataMode === "demo" ? "DEMO DATASET · 24H SAMPLE" : "RECORDED HISTORY"}
        title="Moisture Trend"
        action={
          <div className="chart-legend">
            <span>
              <i className="legend-line green" />
              Moisture
            </span>
            <span>
              <i className="legend-block" />
              Preferred range
            </span>
            <span>
              <i className="legend-line dashed" />
              Threshold
            </span>
          </div>
        }
      />

      <div className="chart-summary">
        <div>
          <span>Current moisture</span>
          <strong>{moisture !== null ? `${formatMoisture(moisture)}%` : "—"}</strong>
          {analysis.netChange !== null && (
            <em>
              <Icon name="trend" size={13} />{" "}
              {analysis.netChange >= 0 ? `+${analysis.netChange}` : analysis.netChange}% net
            </em>
          )}
        </div>
        <div>
          <span>Preferred range</span>
          <strong>
            {preferredRange[0]}–{preferredRange[1]}%
          </strong>
        </div>
        <div>
          <span>Irrigation threshold</span>
          <strong>{threshold}%</strong>
        </div>
        <div>
          <span>Recorded samples</span>
          <strong>
            {history.length} reading{history.length === 1 ? "" : "s"}
            {events.length > 0 ? ` · ${events.length} events` : ""}
          </strong>
        </div>
      </div>

      <MoistureChart
        data={history}
        range={preferredRange}
        threshold={threshold}
        emptyTitle={emptyTitle}
        emptyDescription={emptyDescription}
      />

      <div className="chart-events">
        <span>
          <i /> {events.length > 0 ? "Watering event markers shown" : "No watering event markers in history"}
        </span>
        <span>
          {dataMode === "demo"
            ? "Sample data for visualization testing"
            : analysis.summary}
        </span>
      </div>
    </Card>
  );
}
