import { Card } from "@/components/common/Card";
import { Icon, type IconName } from "@/components/common/Icon";
import type { ConnectionStatus, DataMode, DemoPlantPreset, SensorReading } from "@/types";
import { formatMoisture, formatRelativeTime } from "@/utils/formatters";
import { getMoistureStatus } from "@/utils/moistureLogic";

interface SensorTile {
  icon: IconName;
  label: string;
  value: string;
  unit: string;
  state: string;
  trend: string;
  tone?: "blue" | "amber";
  unavailable?: boolean;
  dotTone?: "green" | "amber" | "red" | "neutral";
}

function SensorCard({ sensor }: { sensor: SensorTile }) {
  return (
    <Card className={`sensor-card ${sensor.unavailable ? "sensor-unavailable" : ""}`}>
      <div className={`sensor-icon ${sensor.tone ? `icon-${sensor.tone}` : ""}`}>
        <Icon name={sensor.icon} size={21} />
      </div>
      <div className="sensor-label">{sensor.label}</div>
      <div className={`sensor-reading ${sensor.unavailable ? "unavailable-text" : ""}`}>
        <span>{sensor.value}</span>
        {sensor.unit && <span className="sensor-unit">{sensor.unit}</span>}
      </div>
      <div className="sensor-footer">
        <span className={`sensor-state state-${sensor.dotTone ?? "green"}`}>
          <span className="mini-dot" />
          {sensor.state}
        </span>
        <span className="sensor-trend" title={sensor.trend}>
          {sensor.trend}
        </span>
      </div>
    </Card>
  );
}

export function SensorGrid({
  dataMode,
  connectionStatus,
  moisture,
  preferredRange,
  threshold,
  latestReading,
  demoPreset,
  demoPumpOn,
  demoWateringDuration,
  demoWateringAmount,
  demoAddedWater,
  demoEventCount,
}: {
  dataMode: DataMode;
  connectionStatus: ConnectionStatus;
  moisture: number | null;
  preferredRange: [number, number];
  threshold: number;
  latestReading: SensorReading | null;
  demoPreset: DemoPlantPreset;
  demoPumpOn: boolean;
  demoWateringDuration: number;
  demoWateringAmount: number;
  demoAddedWater: number;
  demoEventCount: number;
}) {
  const moistureStatus = getMoistureStatus(moisture, preferredRange, threshold, connectionStatus);

  const tiles: SensorTile[] =
    dataMode === "demo"
      ? [
          {
            icon: "droplet",
            label: "Soil Moisture",
            value: formatMoisture(moisture),
            unit: "%",
            state: `${moistureStatus.label} (Demo)`,
            trend: demoPumpOn ? "Increasing (simulated)" : "Sample sensor data",
            dotTone: moistureStatus.tone === "amber" ? "amber" : "green",
          },
          {
            icon: "temperature",
            label: "Temperature",
            value: demoPreset.temperature.toString(),
            unit: "°C",
            state: "Demo sample",
            trend: "Simulated ambient sensor",
            tone: "amber",
            dotTone: "amber",
          },
          {
            icon: "humidity",
            label: "Humidity",
            value: demoPreset.humidity.toString(),
            unit: "% RH",
            state: "Demo sample",
            trend: "Simulated ambient sensor",
            tone: "blue",
            dotTone: "amber",
          },
          {
            icon: "light",
            label: "Light Intensity",
            value: demoPreset.light.toString(),
            unit: "klx",
            state: "Demo sample",
            trend: "Simulated ambient sensor",
            tone: "amber",
            dotTone: "amber",
          },
          {
            icon: "water",
            label: "Water Used",
            value: (demoPreset.todayWater + demoAddedWater).toString(),
            unit: "mL",
            state: "Demo today",
            trend: `${demoEventCount} sample cycles`,
            tone: "blue",
            dotTone: "amber",
          },
          {
            icon: "pump",
            label: "Pump Status",
            value: demoPumpOn ? "ON" : "OFF",
            unit: "",
            state: demoPumpOn ? "Demo watering" : "Demo standby",
            trend: demoPumpOn
              ? `${demoWateringDuration} sec · ${demoWateringAmount} mL`
              : "Simulated relay",
            dotTone: demoPumpOn ? "green" : "amber",
          },
        ]
      : [
          {
            icon: "droplet",
            label: "Soil Moisture",
            value: moisture !== null ? formatMoisture(moisture) : "—",
            unit: moisture !== null ? "%" : "",
            state:
              connectionStatus === "connected_live"
                ? moistureStatus.label
                : connectionStatus === "connected_stale"
                  ? "Stale"
                  : connectionStatus === "sensor_unavailable"
                    ? "No reading"
                    : "Offline",
            trend: latestReading
              ? `Updated ${formatRelativeTime(latestReading.timestamp)}`
              : "Capacitive ESP32 sensor",
            unavailable: moisture === null,
            dotTone:
              connectionStatus === "connected_live"
                ? moistureStatus.tone === "amber"
                  ? "amber"
                  : "green"
                : connectionStatus === "connected_stale"
                  ? "amber"
                  : "red",
          },
          {
            icon: "temperature",
            label: "Temperature",
            value:
              latestReading?.temperature != null ? String(latestReading.temperature) : "N/A",
            unit: latestReading?.temperature != null ? "°C" : "",
            state: latestReading?.temperature != null ? "Live" : "Not connected",
            trend:
              latestReading?.temperature != null
                ? "Backend telemetry"
                : "Sensor not connected",
            tone: "amber",
            unavailable: latestReading?.temperature == null,
            dotTone: latestReading?.temperature != null ? "green" : "neutral",
          },
          {
            icon: "humidity",
            label: "Humidity",
            value: latestReading?.humidity != null ? String(latestReading.humidity) : "N/A",
            unit: latestReading?.humidity != null ? "% RH" : "",
            state: latestReading?.humidity != null ? "Live" : "Not connected",
            trend:
              latestReading?.humidity != null
                ? "Backend telemetry"
                : "Sensor not connected",
            tone: "blue",
            unavailable: latestReading?.humidity == null,
            dotTone: latestReading?.humidity != null ? "green" : "neutral",
          },
          {
            icon: "light",
            label: "Light Intensity",
            value:
              latestReading?.lightIntensity != null
                ? String(latestReading.lightIntensity)
                : "N/A",
            unit: latestReading?.lightIntensity != null ? "klx" : "",
            state: latestReading?.lightIntensity != null ? "Live" : "Not connected",
            trend:
              latestReading?.lightIntensity != null
                ? "Backend telemetry"
                : "Sensor not connected",
            tone: "amber",
            unavailable: latestReading?.lightIntensity == null,
            dotTone: latestReading?.lightIntensity != null ? "green" : "neutral",
          },
          {
            icon: "water",
            label: "Water Used",
            value:
              latestReading?.waterFlowMl != null ? String(latestReading.waterFlowMl) : "N/A",
            unit: latestReading?.waterFlowMl != null ? "mL" : "",
            state: latestReading?.waterFlowMl != null ? "Measured" : "Not available",
            trend:
              latestReading?.waterFlowMl != null
                ? "Flow sensor reading"
                : "Flow sensor not connected",
            tone: "blue",
            unavailable: latestReading?.waterFlowMl == null,
            dotTone: latestReading?.waterFlowMl != null ? "green" : "neutral",
          },
          {
            icon: "pump",
            label: "Pump Status",
            value:
              latestReading?.pumpActive != null
                ? latestReading.pumpActive
                  ? "ON"
                  : "OFF"
                : "N/A",
            unit: "",
            state: latestReading?.pumpActive != null ? "Telemetry" : "Not connected",
            trend:
              latestReading?.pumpActive != null
                ? "Reported by backend"
                : "Hardware control unavailable",
            unavailable: latestReading?.pumpActive == null,
            dotTone: latestReading?.pumpActive != null ? "green" : "neutral",
          },
        ];

  return (
    <div className="sensor-grid">
      {tiles.map((sensor) => (
        <SensorCard key={sensor.label} sensor={sensor} />
      ))}
    </div>
  );
}
