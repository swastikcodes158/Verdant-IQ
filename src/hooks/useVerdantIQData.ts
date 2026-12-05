import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  DEFAULT_MVP_PLANT,
  DEFAULT_SETTINGS,
  resolveApiBaseUrl,
} from "@/config/env";
import { DEMO_NOTIFICATIONS, DEMO_PLANTS } from "@/data/demoData";
import {
  getBackendHealth,
  getLatestSensorReading,
  getPlants,
  getSensorHistory,
} from "@/services/sensorService";
import { toApiError } from "@/services/api";
import type {
  ApiError,
  BackendHealth,
  ConnectionStatus,
  DataMode,
  DryingAnalysis,
  IrrigationEvent,
  IrrigationRecommendation,
  Plant,
  PlantProfileOverride,
  SensorHistoryPoint,
  SensorReading,
  SystemAlert,
  SystemSettings,
} from "@/types";
import { getAgeSeconds } from "@/utils/formatters";
import {
  analyzeMoistureHistory,
  buildLiveSystemAlerts,
  evaluateIrrigationRecommendation,
} from "@/utils/moistureLogic";
import { useLocalStorage } from "./useLocalStorage";

const SETTINGS_STORAGE_KEY = "verdantiq.settings.v1";
const PROFILE_STORAGE_KEY = "verdantiq.plant_profile.v1";
const READ_ALERTS_STORAGE_KEY = "verdantiq.read_alerts.v1";

export function useVerdantIQData() {
  const [settings, setSettings] = useLocalStorage<SystemSettings>(
    SETTINGS_STORAGE_KEY,
    DEFAULT_SETTINGS
  );
  const [profileOverride, setProfileOverride] = useLocalStorage<PlantProfileOverride | null>(
    PROFILE_STORAGE_KEY,
    null
  );
  const [readAlertIds, setReadAlertIds] = useLocalStorage<string[]>(
    READ_ALERTS_STORAGE_KEY,
    []
  );

  // Live backend state
  const [health, setHealth] = useState<BackendHealth | null>(null);
  const [backendPlants, setBackendPlants] = useState<Plant[]>([]);
  const [selectedLivePlantId, setSelectedLivePlantId] = useState<string>("1");
  const [latestReading, setLatestReading] = useState<SensorReading | null>(null);
  const [historyPoints, setHistoryPoints] = useState<SensorHistoryPoint[]>([]);
  const [backendEvents, setBackendEvents] = useState<IrrigationEvent[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(settings.dataMode === "live");
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [lastError, setLastError] = useState<ApiError | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  // Demo-only state (strictly isolated from live data)
  const [selectedDemoPlantId, setSelectedDemoPlantId] = useState<string>(DEMO_PLANTS[0].id);
  const [demoManualMode, setDemoManualMode] = useState(false);
  const [demoSafetyConfirmed, setDemoSafetyConfirmed] = useState(false);
  const [demoPumpOn, setDemoPumpOn] = useState(false);
  const [demoWateringDuration, setDemoWateringDuration] = useState(0);
  const [demoWateringAmount, setDemoWateringAmount] = useState(0);
  const [demoMoistureBoost, setDemoMoistureBoost] = useState(0);
  const [demoAddedWater, setDemoAddedWater] = useState(0);
  const [demoAddedEvents, setDemoAddedEvents] = useState<IrrigationEvent[]>([]);
  const [demoNotifications, setDemoNotifications] = useState<SystemAlert[]>(DEMO_NOTIFICATIONS);

  const activeRequestController = useRef<AbortController | null>(null);
  const isFetchingRef = useRef<boolean>(false);

  const apiBaseUrl = useMemo(
    () => resolveApiBaseUrl(settings.apiBaseUrlOverride),
    [settings.apiBaseUrlOverride]
  );

  const readIdSet = useMemo(() => new Set(readAlertIds), [readAlertIds]);

  const resetDemoPumpState = useCallback(() => {
    setDemoManualMode(false);
    setDemoSafetyConfirmed(false);
    setDemoPumpOn(false);
    setDemoWateringDuration(0);
    setDemoWateringAmount(0);
    setDemoMoistureBoost(0);
    setDemoAddedWater(0);
    setDemoAddedEvents([]);
  }, []);

  // Keep relative times and staleness reactive every 5 seconds
  useEffect(() => {
    const ticker = window.setInterval(() => setNowMs(Date.now()), 5_000);
    return () => window.clearInterval(ticker);
  }, []);

  // Demo simulated pump interval (only active when dataMode === "demo" and demoPumpOn === true)
  useEffect(() => {
    if (settings.dataMode !== "demo" || !demoPumpOn) return;
    const timer = window.setInterval(() => {
      setDemoWateringDuration((v) => v + 1);
      setDemoWateringAmount((v) => v + 4);
      setDemoMoistureBoost((v) => Math.min(v + 0.12, 12));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [settings.dataMode, demoPumpOn]);

  const fetchLiveSnapshot = useCallback(
    async (isInitial: boolean, externalSignal?: AbortSignal) => {
      if (settings.dataMode !== "live") return;
      if (isFetchingRef.current && !isInitial) return;

      isFetchingRef.current = true;
      if (isInitial) {
        setIsLoading(true);
      } else {
        setIsRefreshing(true);
      }

      const controller = new AbortController();
      activeRequestController.current = controller;

      const onExternalAbort = () => controller.abort();
      if (externalSignal) {
        if (externalSignal.aborted) controller.abort();
        else externalSignal.addEventListener("abort", onExternalAbort, { once: true });
      }

      try {
        const healthResult = await getBackendHealth(apiBaseUrl, controller.signal);
        if (controller.signal.aborted) return;

        setHealth(healthResult);
        if (!healthResult.ok) {
          setLastError({
            code: "HTTP_ERROR",
            message: `Backend reported status "${healthResult.statusText}".`,
            endpoint: "/health",
            timestamp: new Date().toISOString(),
          });
          setLastSyncedAt(new Date().toISOString());
          return;
        }

        // Fetch plant metadata first/concurrently, then sensor latest & history
        const plantsList = await getPlants(apiBaseUrl, controller.signal).catch(() => [] as Plant[]);
        if (controller.signal.aborted) return;

        if (plantsList.length > 0) {
          setBackendPlants(plantsList);
        }

        const activePlantId =
          plantsList.find((p) => p.id === selectedLivePlantId)?.numericId ??
          plantsList[0]?.numericId ??
          DEFAULT_MVP_PLANT.numericId;

        const [latestRes, historyRes] = await Promise.all([
          getLatestSensorReading(apiBaseUrl, activePlantId, controller.signal),
          getSensorHistory(apiBaseUrl, activePlantId, 60, controller.signal),
        ]);

        if (controller.signal.aborted) return;

        setLatestReading(latestRes.reading);
        setBackendEvents(latestRes.optionalEvents);
        setHistoryPoints(historyRes.points);
        setLastError(null);
        setLastSyncedAt(new Date().toISOString());
        setNowMs(Date.now());
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
        if (controller.signal.aborted) return;
        setHealth(null);
        setLastError(toApiError(err));
      } finally {
        isFetchingRef.current = false;
        setIsLoading(false);
        setIsRefreshing(false);
        if (externalSignal) {
          externalSignal.removeEventListener("abort", onExternalAbort);
        }
      }
    },
    [apiBaseUrl, selectedLivePlantId, settings.dataMode]
  );

  // Polling lifecycle in Live Mode
  useEffect(() => {
    if (settings.dataMode !== "live") {
      activeRequestController.current?.abort();
      setIsLoading(false);
      setIsRefreshing(false);
      return;
    }

    const mountController = new AbortController();
    void fetchLiveSnapshot(true, mountController.signal);

    const intervalMs = Math.max(3_000, settings.pollingIntervalMs);
    const intervalId = window.setInterval(() => {
      void fetchLiveSnapshot(false, mountController.signal);
    }, intervalMs);

    return () => {
      mountController.abort();
      window.clearInterval(intervalId);
    };
  }, [settings.dataMode, settings.pollingIntervalMs, fetchLiveSnapshot]);

  const refreshNow = useCallback(() => {
    if (settings.dataMode === "live") {
      void fetchLiveSnapshot(false);
    } else {
      setNowMs(Date.now());
    }
  }, [fetchLiveSnapshot, settings.dataMode]);

  const setDataMode = useCallback(
    (mode: DataMode) => {
      if (mode === "live") {
        resetDemoPumpState();
      }
      setSettings((prev) => ({ ...prev, dataMode: mode }));
    },
    [resetDemoPumpState, setSettings]
  );

  const updateSettings = useCallback(
    (patch: Partial<SystemSettings>) => {
      setSettings((prev) => ({ ...prev, ...patch }));
    },
    [setSettings]
  );

  const resetSettings = useCallback(() => {
    resetDemoPumpState();
    setSettings(DEFAULT_SETTINGS);
  }, [resetDemoPumpState, setSettings]);

  const activeDemoPlant = useMemo(
    () => DEMO_PLANTS.find((p) => p.id === selectedDemoPlantId) ?? DEMO_PLANTS[0],
    [selectedDemoPlantId]
  );

  const activeLivePlant: Plant = useMemo(() => {
    const base =
      backendPlants.find((p) => p.id === selectedLivePlantId) ??
      backendPlants[0] ??
      DEFAULT_MVP_PLANT;

    const merged: Plant = {
      ...base,
      name: profileOverride?.name?.trim() || base.name,
      species: profileOverride?.species?.trim() || base.species,
      location: profileOverride?.location?.trim() || base.location,
      notes: profileOverride?.notes?.trim() || base.notes,
      threshold: settings.moistureThreshold,
      preferredRange: settings.preferredRange,
    };
    return merged;
  }, [backendPlants, profileOverride, selectedLivePlantId, settings.moistureThreshold, settings.preferredRange]);

  const currentPlant: Plant = settings.dataMode === "demo" ? {
    ...activeDemoPlant,
    threshold: settings.moistureThreshold || activeDemoPlant.threshold,
    preferredRange: settings.preferredRange,
  } : activeLivePlant;

  const availablePlants: Plant[] = useMemo(() => {
    if (settings.dataMode === "demo") {
      return DEMO_PLANTS;
    }
    return backendPlants.length > 0 ? [activeLivePlant, ...backendPlants.filter((p) => p.id !== activeLivePlant.id)] : [activeLivePlant];
  }, [activeLivePlant, backendPlants, settings.dataMode]);

  // Connection status computation
  const readingAgeSeconds = useMemo(
    () => getAgeSeconds(latestReading?.timestamp, nowMs),
    [latestReading?.timestamp, nowMs]
  );

  const connectionStatus: ConnectionStatus = useMemo(() => {
    if (settings.dataMode === "demo") return "demo";
    if (!health?.ok) return "backend_unavailable";
    if (!latestReading) return "sensor_unavailable";
    if (readingAgeSeconds === null || readingAgeSeconds > settings.staleThresholdSec) {
      return "connected_stale";
    }
    return "connected_live";
  }, [health?.ok, latestReading, readingAgeSeconds, settings.dataMode, settings.staleThresholdSec]);

  const currentMoisture: number | null = useMemo(() => {
    if (settings.dataMode === "demo") {
      return Number((activeDemoPlant.moisture + demoMoistureBoost).toFixed(1));
    }
    if (connectionStatus === "backend_unavailable" || connectionStatus === "sensor_unavailable") {
      return null;
    }
    return latestReading?.soilMoisture ?? null;
  }, [activeDemoPlant.moisture, connectionStatus, demoMoistureBoost, latestReading?.soilMoisture, settings.dataMode]);

  const activeThreshold =
    settings.dataMode === "demo" ? activeDemoPlant.threshold : settings.moistureThreshold;

  const activePreferredRange: [number, number] =
    settings.dataMode === "demo" ? activeDemoPlant.preferredRange : settings.preferredRange;

  const activeHistory: SensorHistoryPoint[] = useMemo(() => {
    if (settings.dataMode === "demo") {
      if (activeDemoPlant.chart.length === 0) return [];
      const last = activeDemoPlant.chart[activeDemoPlant.chart.length - 1];
      return [
        ...activeDemoPlant.chart.slice(0, -1),
        { ...last, soilMoisture: currentMoisture ?? last.soilMoisture },
      ];
    }
    return historyPoints;
  }, [activeDemoPlant.chart, currentMoisture, historyPoints, settings.dataMode]);

  const activeEvents: IrrigationEvent[] = useMemo(() => {
    if (settings.dataMode === "demo") {
      return [...demoAddedEvents, ...activeDemoPlant.events];
    }
    return backendEvents;
  }, [activeDemoPlant.events, backendEvents, demoAddedEvents, settings.dataMode]);

  const recommendation: IrrigationRecommendation = useMemo(() => {
    const timestamp =
      settings.dataMode === "demo"
        ? new Date().toISOString()
        : latestReading?.timestamp ?? null;
    return evaluateIrrigationRecommendation(
      currentMoisture,
      activeThreshold,
      connectionStatus,
      timestamp
    );
  }, [activeThreshold, connectionStatus, currentMoisture, latestReading?.timestamp, settings.dataMode]);

  const dryingAnalysis: DryingAnalysis = useMemo(
    () => analyzeMoistureHistory(activeHistory),
    [activeHistory]
  );

  const alerts: SystemAlert[] = useMemo(() => {
    if (settings.dataMode === "demo") {
      return demoNotifications;
    }
    return buildLiveSystemAlerts({
      connectionStatus,
      latestReading,
      plant: activeLivePlant,
      threshold: activeThreshold,
      staleThresholdSec: settings.staleThresholdSec,
      lastError,
      readIds: readIdSet,
    });
  }, [
    activeLivePlant,
    activeThreshold,
    connectionStatus,
    demoNotifications,
    lastError,
    latestReading,
    readIdSet,
    settings.dataMode,
    settings.staleThresholdSec,
  ]);

  const unreadAlertCount = useMemo(
    () => alerts.filter((a) => !a.read).length,
    [alerts]
  );

  const toggleAlertRead = useCallback(
    (id: string) => {
      if (settings.dataMode === "demo") {
        setDemoNotifications((items) =>
          items.map((item) => (item.id === id ? { ...item, read: !item.read } : item))
        );
        return;
      }
      setReadAlertIds((prev) =>
        prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
      );
    },
    [setReadAlertIds, settings.dataMode]
  );

  const markAllAlertsRead = useCallback(() => {
    if (settings.dataMode === "demo") {
      setDemoNotifications((items) => items.map((item) => ({ ...item, read: true })));
      return;
    }
    setReadAlertIds((prev) => Array.from(new Set([...prev, ...alerts.map((a) => a.id)])));
  }, [alerts, setReadAlertIds, settings.dataMode]);

  const selectPlant = useCallback(
    (id: string) => {
      if (settings.dataMode === "demo") {
        setSelectedDemoPlantId(id);
        resetDemoPumpState();
      } else {
        setSelectedLivePlantId(id);
      }
    },
    [resetDemoPumpState, settings.dataMode]
  );

  // Demo-only manual pump simulation handlers
  const stopDemoWatering = useCallback(() => {
    if (settings.dataMode !== "demo" || !demoPumpOn) return;
    setDemoPumpOn(false);
    setDemoAddedWater((v) => v + demoWateringAmount);
    setDemoAddedEvents((current) => [
      {
        id: `#${activeDemoPlant.events.length + current.length + 28}`,
        timestamp: new Date().toISOString(),
        timeLabel: "Just now (Demo)",
        waterMl: demoWateringAmount,
        initialMoisture: activeDemoPlant.moisture,
        peakMoisture: currentMoisture ?? activeDemoPlant.moisture,
        durationSec: demoWateringDuration,
        source: "demo",
      },
      ...current,
    ]);
    setDemoNotifications((current) => [
      {
        id: `demo-pump-${Date.now()}`,
        severity: "info",
        title: "[DEMO] Simulated irrigation completed",
        detail: `${activeDemoPlant.name} demo simulation recorded ${demoWateringAmount} mL.`,
        timestamp: new Date().toISOString(),
        timeLabel: "Just now (Demo)",
        read: false,
        source: "demo",
      },
      ...current,
    ]);
  }, [
    activeDemoPlant.events.length,
    activeDemoPlant.moisture,
    activeDemoPlant.name,
    currentMoisture,
    demoPumpOn,
    demoWateringAmount,
    demoWateringDuration,
    settings.dataMode,
  ]);

  const toggleDemoManualMode = useCallback(() => {
    if (settings.dataMode !== "demo") return;
    if (demoManualMode) {
      stopDemoWatering();
      setDemoManualMode(false);
      setDemoSafetyConfirmed(false);
    } else {
      setDemoManualMode(true);
    }
  }, [demoManualMode, settings.dataMode, stopDemoWatering]);

  const startDemoWatering = useCallback(() => {
    if (settings.dataMode !== "demo") return;
    setDemoWateringDuration(0);
    setDemoWateringAmount(0);
    setDemoPumpOn(true);
  }, [settings.dataMode]);

  return {
    settings,
    updateSettings,
    resetSettings,
    setDataMode,
    apiBaseUrl,
    connectionStatus,
    health,
    isLoading,
    isRefreshing,
    lastSyncedAt,
    lastError,
    nowMs,
    readingAgeSeconds,
    refreshNow,
    currentPlant,
    availablePlants,
    selectPlant,
    profileOverride,
    setProfileOverride,
    latestReading,
    currentMoisture,
    activeThreshold,
    activePreferredRange,
    activeHistory,
    activeEvents,
    recommendation,
    dryingAnalysis,
    alerts,
    unreadAlertCount,
    toggleAlertRead,
    markAllAlertsRead,
    // Demo-only simulation state
    demoState: {
      preset: activeDemoPlant,
      manualMode: demoManualMode,
      safetyConfirmed: demoSafetyConfirmed,
      pumpOn: demoPumpOn,
      wateringDuration: demoWateringDuration,
      wateringAmount: demoWateringAmount,
      addedWater: demoAddedWater,
      setSafetyConfirmed: setDemoSafetyConfirmed,
      toggleManualMode: toggleDemoManualMode,
      startWatering: startDemoWatering,
      stopWatering: stopDemoWatering,
    },
  };
}

export type VerdantIQState = ReturnType<typeof useVerdantIQData>;
