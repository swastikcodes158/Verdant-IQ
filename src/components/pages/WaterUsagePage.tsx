import { Card } from "@/components/common/Card";
import { CardHeading } from "@/components/common/CardHeading";
import { EmptyState } from "@/components/common/EmptyState";
import { StatusPill } from "@/components/common/StatusPill";
import { WaterConsumptionCard } from "@/components/dashboard/WaterConsumptionCard";
import type { VerdantIQState } from "@/hooks/useVerdantIQData";

export function WaterUsagePage({ state }: { state: VerdantIQState }) {
  const { settings, latestReading, demoState } = state;

  return (
    <div className="subpage-stack">
      <div className="dashboard-intro">
        <div>
          <div className="welcome">Water Usage</div>
          <div className="intro-copy">
            Water volume measurement and flow sensor status
          </div>
        </div>
      </div>

      <div className="content-grid upper-grid">
        <WaterConsumptionCard
          dataMode={settings.dataMode}
          latestReading={latestReading}
          demoPreset={demoState.preset}
          demoAddedWater={demoState.addedWater}
        />

        <Card className="subpage-card">
          <CardHeading
            eyebrow="HARDWARE REQUIREMENT"
            title="Flow Sensor Integration Status"
            action={
              <StatusPill
                tone={
                  settings.dataMode === "demo"
                    ? "amber"
                    : latestReading?.waterFlowMl != null
                      ? "green"
                      : "neutral"
                }
              >
                {settings.dataMode === "demo"
                  ? "DEMO DATA"
                  : latestReading?.waterFlowMl != null
                    ? "CONNECTED"
                    : "NOT CONNECTED"}
              </StatusPill>
            }
          />
          {settings.dataMode === "demo" ? (
            <p className="subpage-muted">
              In Demo Mode, sample water consumption figures (weekly budget, daily usage, and average)
              are displayed to preview the future UI. Switch to Live Mode for actual hardware telemetry.
            </p>
          ) : (
            <EmptyState
              icon="water"
              title="Water-flow measurement unavailable"
              description="The initial MVP uses only one capacitive soil moisture sensor on an ESP32. A physical flow sensor or calibrated pump-duration telemetry endpoint is required before real water consumption can be reported."
              compact
            />
          )}
        </Card>
      </div>
    </div>
  );
}
