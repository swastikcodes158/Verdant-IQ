import { Card } from "@/components/common/Card";
import { CardHeading } from "@/components/common/CardHeading";
import { EmptyState } from "@/components/common/EmptyState";
import { Icon } from "@/components/common/Icon";
import { StatusPill } from "@/components/common/StatusPill";
import type { DataMode, DemoPlantPreset, SensorReading } from "@/types";

export function WaterConsumptionCard({
  dataMode,
  latestReading,
  demoPreset,
  demoAddedWater,
}: {
  dataMode: DataMode;
  latestReading: SensorReading | null;
  demoPreset: DemoPlantPreset;
  demoAddedWater: number;
}) {
  if (dataMode === "demo") {
    const weeklyTotal = demoPreset.weeklyWater + demoAddedWater;
    const todayTotal = demoPreset.todayWater + demoAddedWater;
    const remaining = Math.max(0, demoPreset.budget - weeklyTotal);
    const pct = Math.min(100, Math.round((weeklyTotal / demoPreset.budget) * 100));

    return (
      <Card className="water-card">
        <CardHeading
          title="Water Consumption"
          eyebrow="DEMO SAMPLE · THIS WEEK"
          action={<StatusPill tone="amber">DEMO DATA</StatusPill>}
        />
        <div className="water-main">
          <div>
            <span className="metric-caption">SAMPLE WEEKLY USAGE</span>
            <div className="water-value">
              {weeklyTotal} <span>mL</span>
            </div>
          </div>
          <div className="budget-remaining">
            <strong>{remaining} mL</strong>
            <span>sample remaining</span>
          </div>
        </div>
        <div className="progress-track">
          <div className="progress-value" style={{ width: `${pct}%` }} />
        </div>
        <div className="budget-labels">
          <span>0 mL</span>
          <strong>{pct}% of sample budget</strong>
          <span>{demoPreset.budget.toLocaleString()} mL</span>
        </div>
        <div className="water-stats">
          <div>
            <span>Sample today</span>
            <strong>{todayTotal} mL</strong>
            <em>Simulated total</em>
          </div>
          <div>
            <span>Sample daily avg</span>
            <strong>{Math.round(weeklyTotal / 5)} mL</strong>
            <em>Demo preset</em>
          </div>
        </div>
      </Card>
    );
  }

  const measuredFlow = latestReading?.waterFlowMl;

  return (
    <Card className="water-card">
      <CardHeading
        title="Water Consumption"
        eyebrow="FLOW TELEMETRY"
        action={
          <div className="water-icon">
            <Icon name="water" />
          </div>
        }
      />
      {measuredFlow != null ? (
        <div className="water-main">
          <div>
            <span className="metric-caption">MEASURED FLOW VOLUME</span>
            <div className="water-value">
              {measuredFlow} <span>mL</span>
            </div>
          </div>
          <StatusPill tone="green">MEASURED</StatusPill>
        </div>
      ) : (
        <EmptyState
          icon="water"
          title="Not connected"
          description="No physical flow sensor or backend water-volume telemetry is connected in the current single-sensor MVP."
          compact
        />
      )}
    </Card>
  );
}
