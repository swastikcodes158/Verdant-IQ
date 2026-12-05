import { Card } from "@/components/common/Card";
import { CardHeading } from "@/components/common/CardHeading";
import { EmptyState } from "@/components/common/EmptyState";
import { StatusPill } from "@/components/common/StatusPill";
import { MoistureChart } from "@/components/sensors/MoistureChart";
import type { VerdantIQState } from "@/hooks/useVerdantIQData";

export function AnalyticsPage({ state }: { state: VerdantIQState }) {
  const {
    settings,
    currentPlant,
    activePreferredRange,
    activeThreshold,
    activeHistory,
    activeEvents,
    dryingAnalysis,
  } = state;

  const recoveryEvents = activeEvents.filter(
    (e) => e.peakMoisture > 0 && e.initialMoisture > 0
  );

  return (
    <div className="subpage-stack">
      <div className="dashboard-intro">
        <div>
          <div className="welcome">Moisture Analytics</div>
          <div className="intro-copy">
            Measured history and derived drying statistics for {currentPlant.name}
          </div>
        </div>
      </div>

      <Card className="trend-card">
        <CardHeading
          eyebrow={settings.dataMode === "demo" ? "DEMO DATASET" : "MEASURED HISTORY"}
          title="Historical Soil Moisture Curve"
          action={
            <StatusPill tone={settings.dataMode === "demo" ? "amber" : "green"}>
              {dryingAnalysis.sampleCount} SAMPLES
            </StatusPill>
          }
        />
        <MoistureChart
          data={activeHistory}
          range={activePreferredRange}
          threshold={activeThreshold}
        />
      </Card>

      <div className="content-grid upper-grid">
        <Card className="subpage-card">
          <CardHeading
            eyebrow="DERIVED FROM RECORDED READINGS"
            title="Drying Behaviour Analysis"
            action={
              <StatusPill tone={dryingAnalysis.hasEnoughData ? "blue" : "neutral"}>
                {dryingAnalysis.hasEnoughData ? "DERIVED METRIC" : "INSUFFICIENT DATA"}
              </StatusPill>
            }
          />
          <p className="subpage-muted">{dryingAnalysis.summary}</p>
          <div className="detail-kv-grid">
            <div>
              <span>Minimum moisture (measured)</span>
              <strong>
                {dryingAnalysis.minMoisture !== null ? `${dryingAnalysis.minMoisture}%` : "—"}
              </strong>
            </div>
            <div>
              <span>Maximum moisture (measured)</span>
              <strong>
                {dryingAnalysis.maxMoisture !== null ? `${dryingAnalysis.maxMoisture}%` : "—"}
              </strong>
            </div>
            <div>
              <span>Mean moisture (derived)</span>
              <strong>
                {dryingAnalysis.avgMoisture !== null ? `${dryingAnalysis.avgMoisture}%` : "—"}
              </strong>
            </div>
            <div>
              <span>Drying rate (derived)</span>
              <strong>
                {dryingAnalysis.dryingRatePerHour !== null
                  ? `${dryingAnalysis.dryingRatePerHour}% / hr`
                  : "Insufficient data"}
              </strong>
            </div>
          </div>
        </Card>

        <Card className="subpage-card">
          <CardHeading
            eyebrow="IRRIGATION RESPONSE"
            title="Post-Watering Moisture Recovery"
            action={
              <StatusPill tone={recoveryEvents.length > 0 ? "green" : "neutral"}>
                {recoveryEvents.length > 0
                  ? settings.dataMode === "demo"
                    ? "DEMO EVENTS"
                    : "MEASURED"
                  : "NO EVENTS"}
              </StatusPill>
            }
          />
          {recoveryEvents.length === 0 ? (
            <EmptyState
              icon="analytics"
              title="No watering-recovery events recorded"
              description="Post-watering moisture recovery analysis requires logged irrigation events with pre- and post-watering moisture readings."
              compact
            />
          ) : (
            <div className="channel-list">
              {recoveryEvents.slice(0, 5).map((event) => {
                const gain = Number((event.peakMoisture - event.initialMoisture).toFixed(1));
                return (
                  <div className="channel-row" key={`${event.id}-${event.timestamp}`}>
                    <div>
                      <strong>
                        Event {event.id} · {event.timeLabel}
                      </strong>
                      <span>
                        {event.initialMoisture}% → {event.peakMoisture}% ({event.waterMl} mL in{" "}
                        {event.durationSec}s)
                      </span>
                    </div>
                    <StatusPill tone={event.source === "demo" ? "amber" : "green"}>
                      +{gain}% gain
                    </StatusPill>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
