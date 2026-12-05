import type { ApiError, ConnectionStatus, DataMode } from "@/types";
import { formatRelativeTime } from "@/utils/formatters";
import { Icon } from "./Icon";
import { StatusPill } from "./StatusPill";

export function DataModeBanner({
  dataMode,
  connectionStatus,
  apiBaseUrl,
  lastSyncedAt,
  readingTimestamp,
  isRefreshing,
  lastError,
  onSwitchMode,
  onRefresh,
}: {
  dataMode: DataMode;
  connectionStatus: ConnectionStatus;
  apiBaseUrl: string;
  lastSyncedAt: string | null;
  readingTimestamp: string | null;
  isRefreshing: boolean;
  lastError: ApiError | null;
  onSwitchMode: (mode: DataMode) => void;
  onRefresh: () => void;
}) {
  if (dataMode === "demo") {
    return (
      <div className="mode-banner mode-demo" role="status">
        <div className="mode-banner-main">
          <StatusPill tone="amber">DEMO DATA</StatusPill>
          <span className="mode-banner-text">
            <strong>Sample dataset active</strong> — Showing simulated values for UI testing. Not connected to physical ESP32 hardware.
          </span>
        </div>
        <div className="mode-banner-actions">
          <button className="banner-button" onClick={() => onSwitchMode("live")}>
            Switch to Live Mode
          </button>
        </div>
      </div>
    );
  }

  const stateConfig: Record<
    Exclude<ConnectionStatus, "demo">,
    { tone: "green" | "amber" | "red" | "neutral"; pill: string; message: string; className: string }
  > = {
    connected_live: {
      tone: "green",
      pill: "LIVE DATA",
      message: readingTimestamp
        ? `Connected to ${apiBaseUrl} · Latest sensor reading ${formatRelativeTime(readingTimestamp)}`
        : `Connected to ${apiBaseUrl}`,
      className: "mode-live",
    },
    connected_stale: {
      tone: "amber",
      pill: "STALE DATA",
      message: readingTimestamp
        ? `Backend reachable, but latest soil moisture reading is stale (${formatRelativeTime(readingTimestamp)}).`
        : "Backend reachable, but sensor reading timestamp is stale.",
      className: "mode-stale",
    },
    sensor_unavailable: {
      tone: "amber",
      pill: "SENSOR UNAVAILABLE",
      message: `Backend connected (${apiBaseUrl}), awaiting first soil moisture reading from ESP32.`,
      className: "mode-stale",
    },
    backend_unavailable: {
      tone: "red",
      pill: "BACKEND OFFLINE",
      message: lastError?.message || `Unable to reach FastAPI backend at ${apiBaseUrl}.`,
      className: "mode-offline",
    },
  };

  const cfg = stateConfig[connectionStatus as Exclude<ConnectionStatus, "demo">];

  return (
    <div className={`mode-banner ${cfg.className}`} role="status">
      <div className="mode-banner-main">
        <StatusPill tone={cfg.tone}>{cfg.pill}</StatusPill>
        <span className="mode-banner-text">
          {cfg.message}
          {lastSyncedAt && connectionStatus !== "backend_unavailable" && (
            <span className="mode-sync-meta"> · Polled {formatRelativeTime(lastSyncedAt)}</span>
          )}
        </span>
      </div>
      <div className="mode-banner-actions">
        <button
          className="banner-button subtle"
          onClick={onRefresh}
          disabled={isRefreshing}
          aria-label="Refresh live sensor data"
        >
          <Icon name="refresh" size={14} className={isRefreshing ? "spin" : ""} />
          <span>{isRefreshing ? "Syncing..." : "Refresh"}</span>
        </button>
        <button className="banner-button" onClick={() => onSwitchMode("demo")}>
          Try Demo Data
        </button>
      </div>
    </div>
  );
}
