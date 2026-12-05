import { Card } from "@/components/common/Card";
import { CardHeading } from "@/components/common/CardHeading";
import { EmptyState } from "@/components/common/EmptyState";
import { Icon } from "@/components/common/Icon";
import { StatusPill } from "@/components/common/StatusPill";
import type { VerdantIQState } from "@/hooks/useVerdantIQData";
import { formatDateTime, formatMoisture, formatRelativeTime } from "@/utils/formatters";
import { getMoistureStatus } from "@/utils/moistureLogic";

export function LiveMonitoringPage({ state }: { state: VerdantIQState }) {
  const {
    settings,
    connectionStatus,
    currentPlant,
    latestReading,
    currentMoisture,
    activeThreshold,
    activePreferredRange,
    activeHistory,
    readingAgeSeconds,
    isRefreshing,
    refreshNow,
  } = state;

  const moistureStatus = getMoistureStatus(
    currentMoisture,
    activePreferredRange,
    activeThreshold,
    connectionStatus
  );

  const recentRows = [...activeHistory].reverse().slice(0, 15);

  return (
    <div className="subpage-stack">
      <div className="dashboard-intro">
        <div>
          <div className="welcome">Live Monitoring</div>
          <div className="intro-copy">
            Real-time capacitive soil moisture telemetry for {currentPlant.name}
          </div>
        </div>
        <button
          className="inline-action-button"
          onClick={refreshNow}
          disabled={isRefreshing}
        >
          <Icon name="refresh" size={15} className={isRefreshing ? "spin" : ""} />
          {isRefreshing ? "Refreshing..." : "Refresh now"}
        </button>
      </div>

      <div className="content-grid upper-grid">
        <Card className="subpage-card">
          <CardHeading
            eyebrow={settings.dataMode === "demo" ? "DEMO SAMPLE" : "PRIMARY MVP SENSOR"}
            title="Capacitive Soil Moisture"
            action={<StatusPill tone={moistureStatus.tone}>{moistureStatus.label}</StatusPill>}
          />
          <div className="live-hero-reading">
            <div>
              <span className="live-big-value">
                {currentMoisture !== null ? `${formatMoisture(currentMoisture)}%` : "Unavailable"}
              </span>
              <p className="subpage-muted">
                {settings.dataMode === "demo"
                  ? "Simulated moisture reading from demo preset"
                  : latestReading
                    ? `Recorded ${formatRelativeTime(latestReading.timestamp)} (${formatDateTime(latestReading.timestamp)})`
                    : "No soil moisture reading available from backend"}
              </p>
            </div>
          </div>
          <div className="detail-kv-grid">
            <div>
              <span>Connectivity</span>
              <strong>{connectionStatus.replace(/_/g, " ")}</strong>
            </div>
            <div>
              <span>Data age</span>
              <strong>
                {settings.dataMode === "demo"
                  ? "Simulated"
                  : readingAgeSeconds !== null
                    ? `${readingAgeSeconds} sec (stale limit ${settings.staleThresholdSec}s)`
                    : "—"}
              </strong>
            </div>
            <div>
              <span>Polling interval</span>
              <strong>
                {settings.dataMode === "demo"
                  ? "Paused (Demo)"
                  : `Every ${Math.round(settings.pollingIntervalMs / 1000)} sec`}
              </strong>
            </div>
            <div>
              <span>Source device</span>
              <strong>
                {settings.dataMode === "demo"
                  ? "Demo preset"
                  : latestReading?.source || "ESP32 (awaiting)"}
              </strong>
            </div>
          </div>
        </Card>

        <Card className="subpage-card">
          <CardHeading
            eyebrow="HARDWARE SCOPE"
            title="Sensor Channel Matrix"
            action={<StatusPill tone="neutral">1 OF 5 IN MVP</StatusPill>}
          />
          <div className="channel-list">
            <div className="channel-row">
              <div>
                <strong>Soil Moisture (Capacitive)</strong>
                <span>Connected to ESP32 ADC · Primary live channel</span>
              </div>
              <StatusPill
                tone={
                  connectionStatus === "connected_live"
                    ? "green"
                    : connectionStatus === "demo" || connectionStatus === "connected_stale"
                      ? "amber"
                      : "red"
                }
              >
                {connectionStatus === "connected_live"
                  ? "Live"
                  : connectionStatus === "demo"
                    ? "Demo"
                    : connectionStatus === "connected_stale"
                      ? "Stale"
                      : "Unavailable"}
              </StatusPill>
            </div>
            {[
              { name: "Temperature", value: latestReading?.temperature, unit: "°C" },
              { name: "Humidity", value: latestReading?.humidity, unit: "% RH" },
              { name: "Light Intensity", value: latestReading?.lightIntensity, unit: "klx" },
              { name: "Water Flow", value: latestReading?.waterFlowMl, unit: "mL" },
            ].map((ch) => (
              <div className="channel-row" key={ch.name}>
                <div>
                  <strong>{ch.name}</strong>
                  <span>
                    {settings.dataMode === "demo"
                      ? "Simulated value in Demo Mode only"
                      : ch.value != null
                        ? `${ch.value} ${ch.unit} from backend`
                        : "Sensor not connected in current MVP prototype"}
                  </span>
                </div>
                <StatusPill tone={settings.dataMode === "demo" ? "amber" : ch.value != null ? "green" : "neutral"}>
                  {settings.dataMode === "demo"
                    ? "Demo"
                    : ch.value != null
                      ? "Live"
                      : "Not connected"}
                </StatusPill>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card className="events-card">
        <CardHeading
          eyebrow={settings.dataMode === "demo" ? "DEMO SAMPLES" : "GET /api/sensors/history"}
          title="Recent Soil Moisture Readings"
        />
        {recentRows.length === 0 ? (
          <EmptyState
            icon="activity"
            title="No sensor readings in history"
            description="Once the ESP32 publishes soil moisture readings to FastAPI, timestamped samples will appear here."
            compact
          />
        ) : (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Timestamp</th>
                  <th>Label</th>
                  <th>Soil Moisture</th>
                  <th>Threshold Check</th>
                  <th>Source</th>
                </tr>
              </thead>
              <tbody>
                {recentRows.map((row) => (
                  <tr key={`${row.timestamp}-${row.label}`}>
                    <td>{formatDateTime(row.timestamp)}</td>
                    <td>{row.label}</td>
                    <td>
                      <strong>{row.soilMoisture}%</strong>
                    </td>
                    <td>
                      <StatusPill tone={row.soilMoisture < activeThreshold ? "amber" : "green"}>
                        {row.soilMoisture < activeThreshold ? "Below threshold" : "At/Above threshold"}
                      </StatusPill>
                    </td>
                    <td>{settings.dataMode === "demo" ? "Demo sample" : row.source || "esp32"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
