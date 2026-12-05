import { useState } from "react";
import { EmptyState } from "@/components/common/EmptyState";
import type { SensorHistoryPoint } from "@/types";
import { formatDateTime } from "@/utils/formatters";

export function MoistureChart({
  data,
  range,
  threshold,
  emptyTitle = "No moisture history yet",
  emptyDescription = "Waiting for timestamped soil moisture readings from the ESP32 → FastAPI pipeline.",
}: {
  data: SensorHistoryPoint[];
  range: [number, number];
  threshold: number;
  emptyTitle?: string;
  emptyDescription?: string;
}) {
  const [hovered, setHovered] = useState<number | null>(null);

  if (data.length === 0) {
    return (
      <div className="chart-empty-container">
        <EmptyState icon="trend" title={emptyTitle} description={emptyDescription} compact />
      </div>
    );
  }

  // Compute dynamic Y-axis bounds that always include data points, threshold, and preferred range
  const allValues = [
    ...data.map((d) => d.soilMoisture),
    range[0],
    range[1],
    threshold,
  ];
  const rawMin = Math.min(...allValues);
  const rawMax = Math.max(...allValues);
  const yMin = Math.max(0, Math.floor((rawMin - 5) / 10) * 10);
  const yMax = Math.min(100, Math.max(yMin + 30, Math.ceil((rawMax + 5) / 10) * 10));
  const ySpan = Math.max(10, yMax - yMin);

  const toY = (val: number) => 205 - ((val - yMin) / ySpan) * 180;
  const clampY = (y: number) => Math.max(15, Math.min(212, y));

  const points = data.map((point, index) => ({
    ...point,
    x: data.length === 1 ? 400 : (index / (data.length - 1)) * 800,
    y: clampY(toY(point.soilMoisture)),
  }));

  const linePath =
    points.length > 1
      ? points.map((point, index) => `${index ? "L" : "M"}${point.x} ${point.y}`).join(" ")
      : "";
  const areaPath = points.length > 1 ? `${linePath} L800 220 L0 220Z` : "";
  const activePoint = hovered === null ? null : points[hovered];

  const yTicks = [
    yMax,
    Math.round(yMin + ySpan * (2 / 3)),
    Math.round(yMin + ySpan * (1 / 3)),
    yMin,
  ];

  // Pick up to 6 evenly spaced X-axis labels from real timestamps
  const xLabelIndices = (() => {
    if (points.length === 1) return [0];
    const count = Math.min(6, points.length);
    const indices: number[] = [];
    for (let i = 0; i < count; i++) {
      const idx = Math.round((i / (count - 1)) * (points.length - 1));
      if (!indices.includes(idx)) indices.push(idx);
    }
    return indices;
  })();

  const rangeTop = clampY(toY(range[1]));
  const rangeBottom = clampY(toY(range[0]));
  const thresholdY = clampY(toY(threshold));

  return (
    <div className="chart-wrap" onMouseLeave={() => setHovered(null)}>
      <div className="chart-y-labels" aria-hidden="true">
        {yTicks.map((tick) => (
          <span key={tick}>{tick}%</span>
        ))}
      </div>
      <svg
        className="chart"
        viewBox="0 0 800 250"
        role="img"
        aria-label="Soil moisture history chart"
      >
        <defs>
          <linearGradient id="areaFill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="var(--green-500)" stopOpacity=".25" />
            <stop offset="100%" stopColor="var(--green-500)" stopOpacity=".01" />
          </linearGradient>
        </defs>
        <g className="grid-lines">
          <line x1="0" x2="800" y1="25" y2="25" />
          <line x1="0" x2="800" y1="85" y2="85" />
          <line x1="0" x2="800" y1="145" y2="145" />
          <line x1="0" x2="800" y1="205" y2="205" />
        </g>
        <rect
          className="preferred-zone"
          x="0"
          y={rangeTop}
          width="800"
          height={Math.max(4, rangeBottom - rangeTop)}
          rx="4"
        />
        <line
          className="threshold-line"
          x1="0"
          x2="800"
          y1={thresholdY}
          y2={thresholdY}
        />
        {areaPath && <path className="area" d={areaPath} />}
        {linePath && <path className="chart-line" d={linePath} />}
        {points
          .filter((point) => point.waterMl)
          .map((point) => (
            <g className="watering-event" key={`${point.timestamp}-${point.label}`}>
              <line x1={point.x} x2={point.x} y1="30" y2="210" />
              <circle cx={point.x} cy={point.y} r="6" />
            </g>
          ))}
        <circle
          className="current-point-halo"
          cx={points[points.length - 1].x}
          cy={points[points.length - 1].y}
          r="10"
        />
        <circle
          className="current-point"
          cx={points[points.length - 1].x}
          cy={points[points.length - 1].y}
          r="5"
        />
        {activePoint && (
          <line className="hover-line" x1={activePoint.x} x2={activePoint.x} y1="20" y2="210" />
        )}
        {activePoint && (
          <circle className="hover-point" cx={activePoint.x} cy={activePoint.y} r="6" />
        )}
        <rect
          className="chart-hit-area"
          x="0"
          y="0"
          width="800"
          height="220"
          onMouseMove={(event) => {
            if (points.length === 1) {
              setHovered(0);
              return;
            }
            const bounds = event.currentTarget.getBoundingClientRect();
            const relativeX = ((event.clientX - bounds.left) / bounds.width) * 800;
            const index = Math.max(
              0,
              Math.min(points.length - 1, Math.round((relativeX / 800) * (points.length - 1)))
            );
            setHovered(index);
          }}
        />
      </svg>
      {activePoint && (
        <div
          className={`chart-tooltip ${activePoint.x > 580 ? "align-right" : ""}`}
          style={{ left: `${(activePoint.x / 800) * 100}%` }}
        >
          <strong>{activePoint.label || formatDateTime(activePoint.timestamp)}</strong>
          <span>
            Recorded: <b>{formatDateTime(activePoint.timestamp)}</b>
          </span>
          <span>
            Soil moisture: <b>{activePoint.soilMoisture}%</b>
          </span>
          <span>
            Preferred range: <b>{range[0]}–{range[1]}%</b>
          </span>
          <span>
            Threshold: <b>{threshold}%</b>
          </span>
          {activePoint.waterMl && (
            <span className="tooltip-event">
              Irrigation event: <b>{activePoint.waterMl} mL</b>
            </span>
          )}
        </div>
      )}
      <div className="chart-x-labels" aria-hidden="true">
        {xLabelIndices.map((idx) => (
          <span key={`${idx}-${points[idx].timestamp}`}>{points[idx].label}</span>
        ))}
      </div>
    </div>
  );
}
