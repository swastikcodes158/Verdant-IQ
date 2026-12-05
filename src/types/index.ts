export type DataMode = "live" | "demo";

export type ConnectionStatus =
  | "connected_live"
  | "connected_stale"
  | "backend_unavailable"
  | "sensor_unavailable"
  | "demo";

export interface ApiError {
  code: "NETWORK_ERROR" | "TIMEOUT" | "HTTP_ERROR" | "INVALID_RESPONSE" | "NOT_FOUND";
  message: string;
  status?: number;
  endpoint?: string;
  timestamp: string;
}

export interface SensorReading {
  id?: string | number;
  plantId: number | string;
  soilMoisture: number;
  timestamp: string;
  source: string;
  rawValue?: number;
  temperature?: number | null;
  humidity?: number | null;
  lightIntensity?: number | null;
  waterFlowMl?: number | null;
  pumpActive?: boolean | null;
  calibrated?: boolean | null;
  calibrationDryRaw?: number | null;
  calibrationWetRaw?: number | null;
}

export interface SensorHistoryPoint {
  timestamp: string;
  label: string;
  soilMoisture: number;
  waterMl?: number;
  source?: string;
}

export interface SensorHistory {
  plantId: number | string;
  points: SensorHistoryPoint[];
  totalCount: number;
}

export interface Plant {
  id: string;
  numericId: number;
  name: string;
  species: string;
  location: string;
  sensorLabel: string;
  notes?: string;
  preferredRange: [number, number];
  threshold: number;
  fromBackend: boolean;
}

export interface IrrigationEvent {
  id: string;
  timestamp: string;
  timeLabel: string;
  waterMl: number;
  initialMoisture: number;
  peakMoisture: number;
  durationSec: number;
  source: "backend" | "demo";
}

export interface IrrigationRecommendation {
  status: "recommended" | "not_required" | "unavailable";
  headline: string;
  reason: string;
  logicType: "rule_based_threshold";
  threshold: number;
  evaluatedMoisture: number | null;
  evaluatedAt: string | null;
}

export interface BackendHealth {
  ok: boolean;
  statusText: string;
  databaseOk?: boolean;
  latencyMs: number;
  checkedAt: string;
  version?: string;
}

export interface SystemAlert {
  id: string;
  severity: "info" | "warning" | "critical";
  title: string;
  detail: string;
  timestamp: string;
  timeLabel: string;
  read: boolean;
  source: "system" | "demo";
}

export interface SystemSettings {
  dataMode: DataMode;
  apiBaseUrlOverride: string;
  moistureThreshold: number;
  preferredRange: [number, number];
  pollingIntervalMs: number;
  staleThresholdSec: number;
}

export interface PlantProfileOverride {
  name: string;
  species: string;
  location: string;
  notes: string;
}

export interface DryingAnalysis {
  hasEnoughData: boolean;
  sampleCount: number;
  minMoisture: number | null;
  maxMoisture: number | null;
  avgMoisture: number | null;
  netChange: number | null;
  dryingRatePerHour: number | null;
  spanHours: number | null;
  summary: string;
}

export type NavPage =
  | "Dashboard"
  | "Live Monitoring"
  | "Irrigation"
  | "Analytics"
  | "Plant Profile"
  | "Water Usage"
  | "Alerts"
  | "Sensor Health"
  | "Settings";

export interface DemoPlantPreset extends Plant {
  moisture: number;
  temperature: number;
  humidity: number;
  light: number;
  todayWater: number;
  weeklyWater: number;
  budget: number;
  estimate: string;
  chart: SensorHistoryPoint[];
  events: IrrigationEvent[];
}
