import { Card } from "@/components/common/Card";
import { CardHeading } from "@/components/common/CardHeading";
import { Icon } from "@/components/common/Icon";
import { StatusPill } from "@/components/common/StatusPill";
import type { ConnectionStatus, DataMode, SensorReading } from "@/types";
import { clamp, formatMoisture } from "@/utils/formatters";

export function IrrigationStatusCard({
  dataMode,
  connectionStatus,
  moisture,
  preferredRange,
  threshold,
  latestReading,
  demoState,
}: {
  dataMode: DataMode;
  connectionStatus: ConnectionStatus;
  moisture: number | null;
  preferredRange: [number, number];
  threshold: number;
  latestReading: SensorReading | null;
  demoState: {
    manualMode: boolean;
    safetyConfirmed: boolean;
    pumpOn: boolean;
    wateringDuration: number;
    wateringAmount: number;
    setSafetyConfirmed: (v: boolean) => void;
    toggleManualMode: () => void;
    startWatering: () => void;
    stopWatering: () => void;
  };
}) {
  const isDemo = dataMode === "demo";
  const maxScale = Math.max(60, preferredRange[1] + 20, moisture ?? 0);
  const scaleSpan = maxScale > 60 ? 100 : 60;

  const safeLeftPct = clamp((preferredRange[0] / scaleSpan) * 100, 0, 100);
  const safeRightPct = clamp(100 - (preferredRange[1] / scaleSpan) * 100, 0, 100);
  const fillPct = moisture !== null ? clamp((moisture / scaleSpan) * 100, 0, 100) : 0;

  const backendPumpKnown = !isDemo && latestReading?.pumpActive != null;
  const pumpDisplay = isDemo
    ? demoState.pumpOn
      ? "ON (DEMO)"
      : "OFF (DEMO)"
    : backendPumpKnown
      ? latestReading.pumpActive
        ? "ON"
        : "OFF"
      : "Unavailable";

  return (
    <Card className="irrigation-card">
      <CardHeading
        eyebrow={isDemo ? "DEMO SIMULATION" : "IRRIGATION HARDWARE"}
        title="Irrigation Status"
        action={
          <StatusPill tone={isDemo ? "amber" : backendPumpKnown ? "blue" : "neutral"}>
            {isDemo
              ? demoState.manualMode
                ? "DEMO MANUAL"
                : "DEMO AUTO"
              : backendPumpKnown
                ? "READ-ONLY"
                : "NOT CONNECTED"}
          </StatusPill>
        }
      />
      <div className="irrigation-state">
        <div className="pump-visual">
          <div className="pump-ring">
            <Icon name="pump" size={28} />
          </div>
          <span
            className={`pump-light ${
              (isDemo && demoState.pumpOn) || (!isDemo && latestReading?.pumpActive) ? "on" : ""
            }`}
          />
        </div>
        <div>
          <div className="state-label">PUMP STATUS</div>
          <div className="pump-state">{pumpDisplay}</div>
          <div className="pump-note">
            {isDemo
              ? demoState.pumpOn
                ? `Simulated watering · ${demoState.wateringDuration} sec · ${demoState.wateringAmount} mL`
                : demoState.manualMode
                  ? "Demo manual simulator ready"
                  : "Demo simulation standby (no physical hardware)"
              : backendPumpKnown
                ? "Reported by backend telemetry. Remote actuation is not enabled."
                : "Hardware control not connected in single-sensor MVP."}
          </div>
        </div>
      </div>

      <div className="moisture-meter">
        <div className="meter-header">
          <span>Current soil moisture</span>
          <strong>
            {moisture !== null
              ? `${formatMoisture(moisture)}%`
              : connectionStatus === "backend_unavailable"
                ? "Offline"
                : "Unavailable"}
          </strong>
        </div>
        <div className="meter-track">
          <div
            className="meter-safe-zone"
            style={{ left: `${safeLeftPct}%`, right: `${safeRightPct}%` }}
          />
          {moisture !== null && (
            <>
              <div
                className="meter-fill"
                style={{ width: `${fillPct}%`, right: "auto" }}
              />
              <span
                className="meter-marker"
                style={{ left: `calc(${fillPct}% - 6px)` }}
              />
            </>
          )}
        </div>
        <div className="meter-labels">
          <span>Dry · 0%</span>
          <span>
            Preferred {preferredRange[0]}–{preferredRange[1]}% (Threshold {threshold}%)
          </span>
          <span>Wet · {scaleSpan}%</span>
        </div>
      </div>

      <div className="irrigation-meta">
        <div>
          <span>Configured threshold</span>
          <strong>{threshold}% soil moisture</strong>
        </div>
        <div>
          <span>Hardware actuation</span>
          <strong>{isDemo ? "Demo simulation only" : "Hardware control not connected"}</strong>
        </div>
      </div>

      {isDemo ? (
        <>
          {demoState.manualMode && (
            <div className="manual-controls">
              {!demoState.safetyConfirmed ? (
                <>
                  <div className="manual-safety">
                    <Icon name="alert" size={18} />
                    <span>
                      <strong>Confirm demo simulation</strong>
                      <small>
                        This only simulates pump state in Demo Mode and does not trigger hardware.
                      </small>
                    </span>
                  </div>
                  <button
                    className="control-button confirm"
                    onClick={() => demoState.setSafetyConfirmed(true)}
                  >
                    Confirm demo check
                  </button>
                </>
              ) : (
                <div className="pump-controls">
                  <div>
                    <span>Demo session</span>
                    <strong>
                      {demoState.wateringDuration} sec · {demoState.wateringAmount} mL
                    </strong>
                  </div>
                  <button
                    className={`control-button ${demoState.pumpOn ? "stop" : "start"}`}
                    onClick={() =>
                      demoState.pumpOn ? demoState.stopWatering() : demoState.startWatering()
                    }
                  >
                    {demoState.pumpOn ? "Stop Simulation" : "Simulate Watering"}
                  </button>
                </div>
              )}
            </div>
          )}
          <button
            className={`primary-button ${demoState.manualMode ? "secondary" : ""}`}
            onClick={demoState.toggleManualMode}
          >
            <Icon name={demoState.manualMode ? "activity" : "settings"} size={18} />
            {demoState.manualMode ? "Exit Demo Simulator" : "Open Demo Pump Simulator"}
          </button>
          <div className="safety-note">
            Demo Mode only: simulates UI pump interaction without calling backend hardware APIs.
          </div>
        </>
      ) : (
        <>
          <button className="primary-button" disabled aria-disabled="true">
            <Icon name="pump" size={18} />
            Hardware control not connected
          </button>
          <div className="safety-note">
            Pump control endpoints are not connected in Live Mode. Follow recommendations manually.
          </div>
        </>
      )}
    </Card>
  );
}
