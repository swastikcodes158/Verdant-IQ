import { Card } from "@/components/common/Card";
import { CardHeading } from "@/components/common/CardHeading";
import { EmptyState } from "@/components/common/EmptyState";
import { Icon } from "@/components/common/Icon";
import { StatusPill } from "@/components/common/StatusPill";
import type { DataMode, IrrigationEvent, NavPage } from "@/types";

export function RecentEventsCard({
  dataMode,
  events,
  onNavigate,
  maxRows = 4,
}: {
  dataMode: DataMode;
  events: IrrigationEvent[];
  onNavigate?: (page: NavPage) => void;
  maxRows?: number;
}) {
  return (
    <Card className="events-card">
      <CardHeading
        title="Recent Irrigation Events"
        eyebrow={dataMode === "demo" ? "DEMO ACTIVITY LOG" : "EVENT TRACKING"}
        action={
          onNavigate ? (
            <button className="text-button" onClick={() => onNavigate("Irrigation")}>
              View irrigation details <Icon name="chevron" size={15} />
            </button>
          ) : undefined
        }
      />

      {events.length === 0 ? (
        <EmptyState
          icon="irrigation"
          title="No irrigation events recorded"
          description="Irrigation event tracking is not connected to a backend events endpoint yet. Recorded watering cycles will appear here once implemented."
          compact
        />
      ) : (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Event</th>
                <th>Time</th>
                <th>Water supplied</th>
                <th>Initial moisture</th>
                <th>Peak moisture</th>
                <th>Duration</th>
                <th>Source</th>
              </tr>
            </thead>
            <tbody>
              {events.slice(0, maxRows).map((event) => (
                <tr key={`${event.id}-${event.timestamp}`}>
                  <td>
                    <span className="event-id">{event.id}</span>
                  </td>
                  <td>{event.timeLabel}</td>
                  <td>{event.waterMl} mL</td>
                  <td>{event.initialMoisture}%</td>
                  <td>{event.peakMoisture}%</td>
                  <td>{event.durationSec} sec</td>
                  <td>
                    <StatusPill tone={event.source === "demo" ? "amber" : "green"}>
                      {event.source === "demo" ? "Demo" : "Recorded"}
                    </StatusPill>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
