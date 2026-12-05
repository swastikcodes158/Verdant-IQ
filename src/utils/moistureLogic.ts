import type {
  ApiError,
  ConnectionStatus,
  DryingAnalysis,
  IrrigationRecommendation,
  Plant,
  SensorHistoryPoint,
  SensorReading,
  SystemAlert,
} from "@/types";
import { formatRelativeTime, getAgeSeconds, parseTimestampMs } from "./formatters";

export function getMoistureStatus(
  moisture: number | null,
  preferredRange: [number, number],
  threshold: number,
  connectionStatus: ConnectionStatus
): { label: string; tone: "green" | "amber" | "blue" | "neutral" } {
  if (
    moisture === null ||
    connectionStatus === "backend_unavailable" ||
    connectionStatus === "sensor_unavailable"
  ) {
    return { label: "Unavailable", tone: "neutral" };
  }
  if (connectionStatus === "connected_stale") {
    return { label: "Stale reading", tone: "amber" };
  }
  if (moisture < threshold) {
    return { label: "Below threshold", tone: "amber" };
  }
  if (moisture < preferredRange[0]) {
    return { label: "Low", tone: "amber" };
  }
  if (moisture > preferredRange[1]) {
    return { label: "Above range", tone: "blue" };
  }
  return { label: "Within range", tone: "green" };
}

export function evaluateIrrigationRecommendation(
  moisture: number | null,
  threshold: number,
  connectionStatus: ConnectionStatus,
  evaluatedAt: string | null
): IrrigationRecommendation {
  if (connectionStatus === "backend_unavailable") {
    return {
      status: "unavailable",
      headline: "RECOMMENDATION UNAVAILABLE",
      reason: "Backend API is unreachable. Rule-based evaluation cannot run without live sensor data.",
      logicType: "rule_based_threshold",
      threshold,
      evaluatedMoisture: null,
      evaluatedAt: null,
    };
  }

  if (connectionStatus === "sensor_unavailable" || moisture === null) {
    return {
      status: "unavailable",
      headline: "AWAITING SENSOR READING",
      reason: "No valid soil moisture reading has been received from the ESP32 sensor yet.",
      logicType: "rule_based_threshold",
      threshold,
      evaluatedMoisture: null,
      evaluatedAt: null,
    };
  }

  if (connectionStatus === "connected_stale") {
    return {
      status: "unavailable",
      headline: "STALE DATA — RECOMMENDATION PAUSED",
      reason: `Latest reading (${moisture}%) is stale. New readings are required before making an irrigation decision.`,
      logicType: "rule_based_threshold",
      threshold,
      evaluatedMoisture: moisture,
      evaluatedAt,
    };
  }

  if (moisture < threshold) {
    return {
      status: "recommended",
      headline: "IRRIGATION RECOMMENDED",
      reason: `Measured soil moisture (${moisture}%) is below the configured ${threshold}% threshold.`,
      logicType: "rule_based_threshold",
      threshold,
      evaluatedMoisture: moisture,
      evaluatedAt,
    };
  }

  return {
    status: "not_required",
    headline: "IRRIGATION NOT REQUIRED",
    reason: `Measured soil moisture (${moisture}%) is at or above the configured ${threshold}% threshold.`,
    logicType: "rule_based_threshold",
    threshold,
    evaluatedMoisture: moisture,
    evaluatedAt,
  };
}

export function analyzeMoistureHistory(points: SensorHistoryPoint[]): DryingAnalysis {
  if (points.length === 0) {
    return {
      hasEnoughData: false,
      sampleCount: 0,
      minMoisture: null,
      maxMoisture: null,
      avgMoisture: null,
      netChange: null,
      dryingRatePerHour: null,
      spanHours: null,
      summary: "No historical moisture readings available yet.",
    };
  }

  const values = points.map((p) => p.soilMoisture);
  const minMoisture = Number(Math.min(...values).toFixed(1));
  const maxMoisture = Number(Math.max(...values).toFixed(1));
  const avgMoisture = Number((values.reduce((acc, v) => acc + v, 0) / values.length).toFixed(1));

  if (points.length < 2) {
    return {
      hasEnoughData: false,
      sampleCount: 1,
      minMoisture,
      maxMoisture,
      avgMoisture,
      netChange: null,
      dryingRatePerHour: null,
      spanHours: null,
      summary: "At least two timestamped readings are required to calculate drying trends.",
    };
  }

  const first = points[0];
  const last = points[points.length - 1];
  const netChange = Number((last.soilMoisture - first.soilMoisture).toFixed(1));
  const firstMs = parseTimestampMs(first.timestamp);
  const lastMs = parseTimestampMs(last.timestamp);
  const spanHours =
    firstMs !== null && lastMs !== null && lastMs > firstMs
      ? Number(((lastMs - firstMs) / 3_600_000).toFixed(2))
      : null;

  // Derived average rate across the latest monotonic drying segment (if span >= 3 minutes)
  let dryingRatePerHour: number | null = null;
  if (spanHours !== null && spanHours >= 0.05) {
    let segmentStartIdx = 0;
    for (let i = points.length - 1; i > 0; i--) {
      if (points[i].soilMoisture > points[i - 1].soilMoisture + 1.5) {
        segmentStartIdx = i;
        break;
      }
    }
    const segStart = points[segmentStartIdx];
    const startMs = parseTimestampMs(segStart.timestamp);
    if (startMs !== null && lastMs !== null && lastMs - startMs >= 180_000) {
      const segHours = (lastMs - startMs) / 3_600_000;
      const delta = segStart.soilMoisture - last.soilMoisture;
      dryingRatePerHour = Number((delta / segHours).toFixed(2));
    }
  }

  let summary = `Recorded ${points.length} readings ranging from ${minMoisture}% to ${maxMoisture}%.`;
  if (dryingRatePerHour !== null) {
    if (dryingRatePerHour > 0) {
      summary = `Derived drying rate is ${dryingRatePerHour}%/hr over the latest non-increasing segment.`;
    } else if (dryingRatePerHour < 0) {
      summary = `Moisture increased by ${Math.abs(dryingRatePerHour)}%/hr over the latest segment.`;
    } else {
      summary = "Soil moisture remained stable over the latest segment.";
    }
  }

  return {
    hasEnoughData: true,
    sampleCount: points.length,
    minMoisture,
    maxMoisture,
    avgMoisture,
    netChange,
    dryingRatePerHour,
    spanHours,
    summary,
  };
}

export function buildLiveSystemAlerts(params: {
  connectionStatus: ConnectionStatus;
  latestReading: SensorReading | null;
  plant: Plant;
  threshold: number;
  staleThresholdSec: number;
  lastError: ApiError | null;
  readIds: Set<string>;
}): SystemAlert[] {
  const { connectionStatus, latestReading, plant, threshold, staleThresholdSec, lastError, readIds } = params;
  const alerts: SystemAlert[] = [];
  const nowIso = new Date().toISOString();

  if (connectionStatus === "backend_unavailable") {
    const id = "sys-backend-offline";
    alerts.push({
      id,
      severity: "critical",
      title: "Backend API unreachable",
      detail: lastError?.message || "Unable to connect to the FastAPI backend. Check server status and VITE_API_BASE_URL.",
      timestamp: lastError?.timestamp || nowIso,
      timeLabel: formatRelativeTime(lastError?.timestamp || nowIso),
      read: readIds.has(id),
      source: "system",
    });
  } else if (connectionStatus === "sensor_unavailable") {
    const id = "sys-sensor-unavailable";
    alerts.push({
      id,
      severity: "warning",
      title: "No soil moisture reading available",
      detail: `Backend is online, but no reading is available for ${plant.name}. Verify the ESP32 is posting to /api/sensors/readings.`,
      timestamp: nowIso,
      timeLabel: "Active",
      read: readIds.has(id),
      source: "system",
    });
  } else if (connectionStatus === "connected_stale" && latestReading) {
    const age = getAgeSeconds(latestReading.timestamp);
    const id = "sys-stale-reading";
    alerts.push({
      id,
      severity: "warning",
      title: "Sensor data is stale",
      detail: `Last soil moisture reading (${latestReading.soilMoisture}%) was received ${formatRelativeTime(latestReading.timestamp)} (limit: ${staleThresholdSec}s).`,
      timestamp: latestReading.timestamp,
      timeLabel: age !== null ? `${age}s old` : "Stale",
      read: readIds.has(id),
      source: "system",
    });
  }

  if (
    (connectionStatus === "connected_live" || connectionStatus === "connected_stale") &&
    latestReading &&
    latestReading.soilMoisture < threshold
  ) {
    const id = "sys-moisture-low";
    alerts.push({
      id,
      severity: "warning",
      title: "Soil moisture below threshold",
      detail: `${plant.name} reading is ${latestReading.soilMoisture}%, which is below the configured ${threshold}% threshold.`,
      timestamp: latestReading.timestamp,
      timeLabel: formatRelativeTime(latestReading.timestamp),
      read: readIds.has(id),
      source: "system",
    });
  }

  return alerts;
}
