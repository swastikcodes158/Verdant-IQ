import type { Plant, SystemSettings } from "@/types";

export const DEFAULT_API_BASE_URL =
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim().replace(/\/+$/, "") ||
  "http://localhost:8000";

export const DEFAULT_POLLING_INTERVAL_MS = 10_000;
export const DEFAULT_STALE_THRESHOLD_SEC = 120;
export const REQUEST_TIMEOUT_MS = 6_000;

export const DEFAULT_SETTINGS: SystemSettings = {
  dataMode: "live",
  apiBaseUrlOverride: "",
  moistureThreshold: 28,
  preferredRange: [28, 42],
  pollingIntervalMs: DEFAULT_POLLING_INTERVAL_MS,
  staleThresholdSec: DEFAULT_STALE_THRESHOLD_SEC,
};

export const DEFAULT_MVP_PLANT: Plant = {
  id: "1",
  numericId: 1,
  name: "MVP Test Plant #1",
  species: "Single-plant prototype",
  location: "ESP32 Sensor Node 1",
  sensorLabel: "Capacitive Soil Moisture Sensor (ESP32)",
  notes: "Initial single-plant MVP configuration.",
  preferredRange: [28, 42],
  threshold: 28,
  fromBackend: false,
};

export function resolveApiBaseUrl(override?: string): string {
  const cleaned = override?.trim().replace(/\/+$/, "");
  return cleaned || DEFAULT_API_BASE_URL;
}
