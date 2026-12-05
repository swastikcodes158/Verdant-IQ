import { Card } from "@/components/common/Card";
import { CardHeading } from "@/components/common/CardHeading";
import { Icon } from "@/components/common/Icon";
import { StatusPill } from "@/components/common/StatusPill";
import type { VerdantIQState } from "@/hooks/useVerdantIQData";
import { formatDateTime, formatRelativeTime } from "@/utils/formatters";

export function SensorHealthPage({ state }: { state: VerdantIQState }) {
  const {
    settings,
    apiBaseUrl,
    connectionStatus,
    health,
    latestReading,
    readingAgeSeconds,
    lastSyncedAt,
    lastError,
    isRefreshing,
    refreshNow,
  } = state;

  const isCalibrated = Boolean(
    latestReading?.calibrated &&
      latestReading.calibrationDryRaw != null &&
      latestReading.calibrationWetRaw != null
  );

  return (
    <div className="subpage-stack">
      <div className="dashboard-intro">
        <div>
          <div className="welcome">Sensor &amp; Backend Health</div>
          <div className="intro-copy">
            ESP32 capacitive soil sensor diagnostics, freshness checks, and calibration status
          </div>
        </div>
        <button
          className="inline-action-button"
          onClick={refreshNow}
          disabled={isRefreshing || settings.dataMode === "demo"}
        >
          <Icon name="refresh" size={15} className={isRefreshing ? "spin" : ""} />
          Check health
        </button>
      </div>

      <div className="content-grid upper-grid">
        <Card className="subpage-card">
          <CardHeading
            eyebrow="FASTAPI + SQLITE PIPELINE"
            title="Backend & Soil Sensor Diagnostics"
            action={
              <StatusPill
                tone={
                  connectionStatus === "connected_live"
                    ? "green"
                    : connectionStatus === "backend_unavailable"
                      ? "red"
                      : "amber"
                }
              >
                {connectionStatus.replace(/_/g, " ").toUpperCase()}
              </StatusPill>
            }
          />
          <div className="detail-kv-grid">
            <div>
              <span>Configured API URL</span>
              <strong>{apiBaseUrl}</strong>
            </div>
            <div>
              <span>GET /health status</span>
              <strong>
                {settings.dataMode === "demo"
                  ? "Paused (Demo Mode)"
                  : health?.ok
                    ? `OK (${health.latencyMs} ms)`
                    : "Unreachable"}
              </strong>
            </div>
            <div>
              <span>Last reading timestamp</span>
              <strong>
                {latestReading ? formatDateTime(latestReading.timestamp) : "None received"}
              </strong>
            </div>
            <div>
              <span>Data freshness</span>
              <strong>
                {settings.dataMode === "demo"
                  ? "Demo dataset"
                  : readingAgeSeconds !== null
                    ? `${formatRelativeTime(latestReading?.timestamp)} (${readingAgeSeconds}s / ${settings.staleThresholdSec}s max)`
                    : "Unavailable"}
              </strong>
            </div>
            <div>
              <span>Last frontend poll</span>
              <strong>{lastSyncedAt ? formatDateTime(lastSyncedAt) : "Not yet polled"}</strong>
            </div>
            <div>
              <span>Raw ADC reading</span>
              <strong>
                {latestReading?.rawValue != null ? latestReading.rawValue : "Not provided by API"}
              </strong>
            </div>
          </div>
          {lastError && settings.dataMode === "live" && (
            <div className="error-callout">
              <strong>Last API error ({lastError.code}):</strong> {lastError.message}
            </div>
          )}
        </Card>

        <Card className="subpage-card">
          <CardHeading
            eyebrow="CALIBRATION & EXPANSION"
            title="Calibration & Hardware Inventory"
            action={
              <StatusPill tone={isCalibrated ? "green" : "neutral"}>
                {isCalibrated ? "RECORDED" : "NOT RECORDED"}
              </StatusPill>
            }
          />
          <div className="channel-list">
            <div className="channel-row">
              <div>
                <strong>Capacitive Soil Moisture Calibration</strong>
                <span>
                  {isCalibrated
                    ? `Dry ADC: ${latestReading?.calibrationDryRaw} · Wet ADC: ${latestReading?.calibrationWetRaw}`
                    : "Calibration constants have not been recorded by the backend yet."}
                </span>
              </div>
              <StatusPill tone={isCalibrated ? "green" : "neutral"}>
                {isCalibrated ? "Calibrated" : "Uncalibrated"}
              </StatusPill>
            </div>
            {[
              "Ambient Temperature Sensor",
              "Relative Humidity Sensor",
              "Ambient Light Sensor",
              "Water Flow / Pump Telemetry",
            ].map((item) => (
              <div className="channel-row" key={item}>
                <div>
                  <strong>{item}</strong>
                  <span>Planned future expansion · Not connected in MVP</span>
                </div>
                <StatusPill tone="neutral">Not connected</StatusPill>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
