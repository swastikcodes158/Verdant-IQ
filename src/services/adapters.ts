import { DEFAULT_MVP_PLANT } from "@/config/env";
import type {
  BackendHealth,
  IrrigationEvent,
  Plant,
  SensorHistory,
  SensorHistoryPoint,
  SensorReading,
} from "@/types";
import { formatClockTime, formatDateTime } from "@/utils/formatters";

/**
 * Backend Adapter / Normalisation Layer (Awaiting Final Backend Schema Agreement)
 *
 * Isolates FastAPI payload variations from UI components.
 * Supports snake_case (FastAPI/Pydantic default) and camelCase variants, plus wrapped
 * or unwrapped responses.
 */

type UnknownRecord = Record<string, unknown>;

function asRecord(value: unknown): UnknownRecord | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as UnknownRecord)
    : null;
}

function asNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function asString(value: unknown): string | null {
  return typeof value === "string" && value.trim() !== "" ? value.trim() : null;
}

function asBoolean(value: unknown): boolean | null {
  return typeof value === "boolean" ? value : null;
}

export function adaptHealthResponse(raw: unknown, latencyMs: number): BackendHealth {
  const obj = asRecord(raw);
  const statusStr = asString(obj?.status) ?? asString(obj?.state) ?? "ok";
  const normalized = statusStr.toLowerCase();
  const explicitlyUnhealthy = normalized === "error" || normalized === "down" || normalized === "unhealthy";
  const dbField = obj?.database ?? obj?.db_ok ?? obj?.sqlite;
  const databaseOk = typeof dbField === "boolean" ? dbField : typeof dbField === "string" ? dbField === "ok" || dbField === "connected" : undefined;

  return {
    ok: !explicitlyUnhealthy,
    statusText: statusStr,
    databaseOk,
    latencyMs,
    checkedAt: new Date().toISOString(),
    version: asString(obj?.version) ?? undefined,
  };
}

export function adaptSensorReading(raw: unknown): SensorReading | null {
  const root = asRecord(raw);
  if (!root) return null;

  // Support wrapped `{ reading: {...} }` or `{ data: {...} }`
  const obj = asRecord(root.reading) ?? asRecord(root.data) ?? root;

  const moisture =
    asNumber(obj.soil_moisture) ??
    asNumber(obj.soilMoisture) ??
    asNumber(obj.moisture);

  if (moisture === null) {
    return null;
  }

  const timestamp =
    asString(obj.timestamp) ??
    asString(obj.recorded_at) ??
    asString(obj.created_at) ??
    asString(obj.updated_at);

  if (!timestamp) {
    return null;
  }

  const plantId =
    asNumber(obj.plant_id) ??
    asNumber(obj.plantId) ??
    asString(obj.plant_id) ??
    asString(obj.plantId) ??
    1;

  return {
    id: (asNumber(obj.id) ?? asString(obj.id)) ?? undefined,
    plantId,
    soilMoisture: Number(moisture.toFixed(1)),
    timestamp,
    source: asString(obj.source) ?? "esp32",
    rawValue: asNumber(obj.raw_value) ?? asNumber(obj.rawValue) ?? asNumber(obj.adc_raw) ?? undefined,
    temperature: asNumber(obj.temperature),
    humidity: asNumber(obj.humidity),
    lightIntensity: asNumber(obj.light_intensity) ?? asNumber(obj.light),
    waterFlowMl: asNumber(obj.water_flow_ml) ?? asNumber(obj.water_ml),
    pumpActive: asBoolean(obj.pump_active) ?? asBoolean(obj.pump_on),
    calibrated: asBoolean(obj.calibrated),
    calibrationDryRaw: asNumber(obj.calibration_dry_raw),
    calibrationWetRaw: asNumber(obj.calibration_wet_raw),
  };
}

export function adaptSensorHistory(raw: unknown, fallbackPlantId: number | string = 1): SensorHistory {
  let items: unknown[] = [];
  let plantId: number | string = fallbackPlantId;
  let totalCount: number | null = null;

  if (Array.isArray(raw)) {
    items = raw;
  } else {
    const obj = asRecord(raw);
    if (obj) {
      const candidate = obj.readings ?? obj.history ?? obj.items ?? obj.data;
      if (Array.isArray(candidate)) {
        items = candidate;
      }
      plantId =
        asNumber(obj.plant_id) ??
        asNumber(obj.plantId) ??
        asString(obj.plant_id) ??
        fallbackPlantId;
      totalCount = asNumber(obj.total) ?? asNumber(obj.count);
    }
  }

  const points: SensorHistoryPoint[] = [];
  for (const item of items) {
    const obj = asRecord(item);
    if (!obj) continue;
    const moisture =
      asNumber(obj.soil_moisture) ??
      asNumber(obj.soilMoisture) ??
      asNumber(obj.moisture);
    const timestamp =
      asString(obj.timestamp) ??
      asString(obj.recorded_at) ??
      asString(obj.created_at);
    if (moisture === null || !timestamp) continue;

    points.push({
      timestamp,
      label: formatClockTime(timestamp),
      soilMoisture: Number(moisture.toFixed(1)),
      waterMl: asNumber(obj.water_ml) ?? asNumber(obj.waterMl) ?? undefined,
      source: asString(obj.source) ?? undefined,
    });
  }

  points.sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp));

  return {
    plantId,
    points,
    totalCount: totalCount ?? points.length,
  };
}

export function adaptPlantsResponse(raw: unknown): Plant[] {
  let items: unknown[] = [];

  if (Array.isArray(raw)) {
    items = raw;
  } else {
    const obj = asRecord(raw);
    if (obj) {
      const candidate = obj.plants ?? obj.items ?? obj.data;
      if (Array.isArray(candidate)) {
        items = candidate;
      } else if (obj.id !== undefined || obj.name !== undefined) {
        items = [obj];
      }
    }
  }

  const adapted: Plant[] = [];
  for (const item of items) {
    const obj = asRecord(item);
    if (!obj) continue;

    const rawId = asNumber(obj.id) ?? asString(obj.id) ?? 1;
    const numericId = typeof rawId === "number" ? rawId : Number(rawId) || 1;
    const threshold =
      asNumber(obj.moisture_threshold) ??
      asNumber(obj.threshold) ??
      DEFAULT_MVP_PLANT.threshold;
    const minRange =
      asNumber(obj.preferred_min) ??
      asNumber(obj.min_moisture) ??
      threshold;
    const maxRange =
      asNumber(obj.preferred_max) ??
      asNumber(obj.max_moisture) ??
      Math.max(minRange + 14, DEFAULT_MVP_PLANT.preferredRange[1]);

    adapted.push({
      id: String(rawId),
      numericId,
      name: asString(obj.name) ?? DEFAULT_MVP_PLANT.name,
      species: asString(obj.species) ?? DEFAULT_MVP_PLANT.species,
      location: asString(obj.location) ?? DEFAULT_MVP_PLANT.location,
      sensorLabel: asString(obj.sensor_label) ?? asString(obj.sensor_id) ?? DEFAULT_MVP_PLANT.sensorLabel,
      notes: asString(obj.notes) ?? undefined,
      preferredRange: [minRange, maxRange],
      threshold,
      fromBackend: true,
    });
  }

  return adapted;
}

export function adaptIrrigationEvents(raw: unknown): IrrigationEvent[] {
  const obj = asRecord(raw);
  const candidate = Array.isArray(raw)
    ? raw
    : obj?.irrigation_events ?? obj?.events ?? obj?.items;
  if (!Array.isArray(candidate)) return [];

  const events: IrrigationEvent[] = [];
  for (const item of candidate) {
    const row = asRecord(item);
    if (!row) continue;
    const timestamp = asString(row.timestamp) ?? asString(row.created_at) ?? new Date().toISOString();
    const waterMl = asNumber(row.water_ml) ?? asNumber(row.water) ?? 0;
    const initialMoisture = asNumber(row.initial_moisture) ?? asNumber(row.initial) ?? 0;
    const peakMoisture = asNumber(row.peak_moisture) ?? asNumber(row.peak) ?? 0;
    const durationSec = asNumber(row.duration_sec) ?? asNumber(row.duration) ?? 0;
    const id = asString(row.id) ?? (asNumber(row.id) !== null ? `#${row.id}` : `#${events.length + 1}`);

    events.push({
      id,
      timestamp,
      timeLabel: formatDateTime(timestamp),
      waterMl,
      initialMoisture,
      peakMoisture,
      durationSec,
      source: "backend",
    });
  }
  return events;
}
