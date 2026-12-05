import { Card } from "@/components/common/Card";
import { CardHeading } from "@/components/common/CardHeading";
import { StatusPill } from "@/components/common/StatusPill";
import { IrrigationStatusCard } from "@/components/dashboard/IrrigationStatusCard";
import { RecentEventsCard } from "@/components/dashboard/RecentEventsCard";
import type { VerdantIQState } from "@/hooks/useVerdantIQData";

export function IrrigationPage({ state }: { state: VerdantIQState }) {
  const {
    settings,
    updateSettings,
    connectionStatus,
    currentPlant,
    currentMoisture,
    activeThreshold,
    activePreferredRange,
    latestReading,
    activeEvents,
    recommendation,
    demoState,
  } = state;

  const handleThresholdChange = (value: number) => {
    const clamped = Math.max(5, Math.min(90, value));
    updateSettings({
      moistureThreshold: clamped,
      preferredRange: [clamped, Math.max(clamped + 5, settings.preferredRange[1])],
    });
  };

  return (
    <div className="subpage-stack">
      <div className="dashboard-intro">
        <div>
          <div className="welcome">Irrigation Control &amp; Rules</div>
          <div className="intro-copy">
            Threshold configuration, rule-based watering advice, and event log for {currentPlant.name}
          </div>
        </div>
      </div>

      <div className="content-grid upper-grid">
        <IrrigationStatusCard
          dataMode={settings.dataMode}
          connectionStatus={connectionStatus}
          moisture={currentMoisture}
          preferredRange={activePreferredRange}
          threshold={activeThreshold}
          latestReading={latestReading}
          demoState={demoState}
        />

        <Card className="subpage-card">
          <CardHeading
            eyebrow="TRANSPARENT RULE ENGINE"
            title="Threshold Configuration & Recommendation"
            action={<StatusPill tone="neutral">RULE-BASED</StatusPill>}
          />

          <div
            className={`decision-banner banner-${
              recommendation.status === "recommended"
                ? "amber"
                : recommendation.status === "not_required"
                  ? "green"
                  : "neutral"
            }`}
          >
            <span className="decision-check">
              {recommendation.status === "not_required"
                ? "✓"
                : recommendation.status === "recommended"
                  ? "!"
                  : "–"}
            </span>
            <div>
              <strong>{recommendation.headline}</strong>
              <span>{recommendation.reason}</span>
            </div>
          </div>

          <div className="form-group">
            <div className="range-header">
              <label htmlFor="irrigation-threshold">Irrigation threshold (%)</label>
              <strong>{settings.moistureThreshold}%</strong>
            </div>
            <input
              id="irrigation-threshold"
              type="range"
              min={5}
              max={80}
              step={1}
              value={settings.moistureThreshold}
              onChange={(e) => handleThresholdChange(Number(e.target.value))}
            />
            <p className="field-help">
              Rule: If fresh soil moisture is below {settings.moistureThreshold}%, the system displays
              &ldquo;Irrigation recommended&rdquo;. If data is stale or unavailable, no recommendation is issued.
            </p>
          </div>

          <div className="detail-kv-grid">
            <div>
              <span>Logic classification</span>
              <strong>Deterministic threshold rule</strong>
            </div>
            <div>
              <span>Pump API endpoint</span>
              <strong>Not connected in MVP</strong>
            </div>
          </div>
        </Card>
      </div>

      <RecentEventsCard dataMode={settings.dataMode} events={activeEvents} maxRows={20} />
    </div>
  );
}
