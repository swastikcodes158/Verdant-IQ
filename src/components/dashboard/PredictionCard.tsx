import { Card } from "@/components/common/Card";
import { CardHeading } from "@/components/common/CardHeading";
import { StatusPill } from "@/components/common/StatusPill";
import type { DataMode, DemoPlantPreset, DryingAnalysis } from "@/types";
import { formatMoisture } from "@/utils/formatters";

export function PredictionCard({
  dataMode,
  moisture,
  threshold,
  demoPreset,
  analysis,
}: {
  dataMode: DataMode;
  moisture: number | null;
  threshold: number;
  demoPreset: DemoPlantPreset;
  analysis: DryingAnalysis;
}) {
  if (dataMode === "demo") {
    return (
      <Card className="prediction-card">
        <CardHeading
          title="Next Irrigation Estimate"
          eyebrow="DEMO PLACEHOLDER"
          action={<StatusPill tone="amber">DEMO ESTIMATE</StatusPill>}
        />
        <div className="prediction-main">
          <div className="clock">
            <span className="clock-hand short" />
            <span className="clock-hand long" />
          </div>
          <div>
            <span>Sample estimate</span>
            <strong>{demoPreset.estimate}</strong>
            <em>Illustrative demo value only</em>
          </div>
        </div>
        <div className="prediction-values">
          <div>
            <span>Sample moisture</span>
            <strong>{formatMoisture(moisture)}%</strong>
          </div>
          <div>
            <span>Threshold</span>
            <strong>{threshold}%</strong>
          </div>
          <div>
            <span>Model status</span>
            <strong>Unvalidated</strong>
          </div>
        </div>
        <p className="prediction-note">
          Demo preview only. Real adaptive prediction requires repeated watering-recovery cycles.
        </p>
      </Card>
    );
  }

  return (
    <Card className="prediction-card">
      <CardHeading
        title="Adaptive Irrigation Estimate"
        eyebrow="FUTURE CAPABILITY"
        action={<StatusPill tone="neutral">INSUFFICIENT DATA</StatusPill>}
      />
      <div className="prediction-main neutral-box">
        <div className="clock muted-clock">
          <span className="clock-hand short" />
          <span className="clock-hand long" />
        </div>
        <div>
          <span>Prediction status</span>
          <strong className="insufficient-title">Insufficient data</strong>
          <em>Threshold rule active instead</em>
        </div>
      </div>
      <div className="prediction-values">
        <div>
          <span>Current moisture</span>
          <strong>{moisture !== null ? `${formatMoisture(moisture)}%` : "—"}</strong>
        </div>
        <div>
          <span>Rule threshold</span>
          <strong>{threshold}%</strong>
        </div>
        <div>
          <span>Samples logged</span>
          <strong>{analysis.sampleCount}</strong>
        </div>
      </div>
      <p className="prediction-note">
        Time-to-threshold prediction requires repeated moisture readings and observed post-watering recovery cycles. No unvalidated forecast or confidence score is generated in the MVP.
      </p>
    </Card>
  );
}
