import type { BackendHealth, IrrigationEvent, Plant, SensorHistory, SensorReading } from "@/types";
import {
  adaptHealthResponse,
  adaptIrrigationEvents,
  adaptPlantsResponse,
  adaptSensorHistory,
  adaptSensorReading,
} from "./adapters";
import { ApiClientError, fetchJson } from "./api";

export async function getBackendHealth(
  baseUrl: string,
  signal?: AbortSignal
): Promise<BackendHealth> {
  const { data, latencyMs } = await fetchJson<unknown>(baseUrl, "/health", { signal });
  return adaptHealthResponse(data, latencyMs);
}

export async function getLatestSensorReading(
  baseUrl: string,
  plantId: number | string = 1,
  signal?: AbortSignal
): Promise<{ reading: SensorReading | null; optionalEvents: IrrigationEvent[] }> {
  try {
    const query = plantId ? `?plant_id=${encodeURIComponent(String(plantId))}` : "";
    const { data } = await fetchJson<unknown>(baseUrl, `/api/sensors/latest${query}`, { signal });
    return {
      reading: adaptSensorReading(data),
      optionalEvents: adaptIrrigationEvents(data),
    };
  } catch (error) {
    // 404 or empty response on /api/sensors/latest means backend is online but no readings exist yet.
    if (error instanceof ApiClientError && error.apiError.code === "NOT_FOUND") {
      return { reading: null, optionalEvents: [] };
    }
    throw error;
  }
}

export async function getSensorHistory(
  baseUrl: string,
  plantId: number | string = 1,
  limit = 48,
  signal?: AbortSignal
): Promise<SensorHistory> {
  try {
    const query = `?plant_id=${encodeURIComponent(String(plantId))}&limit=${limit}`;
    const { data } = await fetchJson<unknown>(baseUrl, `/api/sensors/history${query}`, { signal });
    return adaptSensorHistory(data, plantId);
  } catch (error) {
    if (error instanceof ApiClientError && error.apiError.code === "NOT_FOUND") {
      return { plantId, points: [], totalCount: 0 };
    }
    throw error;
  }
}

export async function getPlants(
  baseUrl: string,
  signal?: AbortSignal
): Promise<Plant[]> {
  try {
    const { data } = await fetchJson<unknown>(baseUrl, "/api/plants", { signal });
    return adaptPlantsResponse(data);
  } catch (error) {
    if (error instanceof ApiClientError && error.apiError.code === "NOT_FOUND") {
      return [];
    }
    throw error;
  }
}
