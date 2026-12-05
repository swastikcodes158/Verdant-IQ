import { useState } from "react";
import { Card } from "@/components/common/Card";
import { CardHeading } from "@/components/common/CardHeading";
import { EmptyState } from "@/components/common/EmptyState";
import { StatusPill } from "@/components/common/StatusPill";
import type { VerdantIQState } from "@/hooks/useVerdantIQData";

export function AlertsPage({ state }: { state: VerdantIQState }) {
  const { settings, alerts, unreadAlertCount, toggleAlertRead, markAllAlertsRead } = state;
  const [filter, setFilter] = useState<"all" | "unread">("all");

  const visibleAlerts = filter === "unread" ? alerts.filter((a) => !a.read) : alerts;

  return (
    <div className="subpage-stack">
      <div className="dashboard-intro">
        <div>
          <div className="welcome">System Alerts</div>
          <div className="intro-copy">
            {settings.dataMode === "demo"
              ? "Sample notifications for Demo Mode"
              : "Genuine connection, staleness, sensor, and threshold alerts"}
          </div>
        </div>
        <div className="filter-row">
          <button
            className={`inline-action-button ${filter === "all" ? "active" : ""}`}
            onClick={() => setFilter("all")}
          >
            All ({alerts.length})
          </button>
          <button
            className={`inline-action-button ${filter === "unread" ? "active" : ""}`}
            onClick={() => setFilter("unread")}
          >
            Unread ({unreadAlertCount})
          </button>
          {unreadAlertCount > 0 && (
            <button className="inline-action-button" onClick={markAllAlertsRead}>
              Mark all read
            </button>
          )}
        </div>
      </div>

      <Card className="subpage-card">
        <CardHeading
          eyebrow={settings.dataMode === "demo" ? "DEMO NOTIFICATIONS" : "RUNTIME DIAGNOSTICS"}
          title="Active Alerts & Notices"
        />

        {visibleAlerts.length === 0 ? (
          <EmptyState
            icon="bell"
            title={filter === "unread" ? "No unread alerts" : "No active system alerts"}
            description={
              settings.dataMode === "demo"
                ? "All sample alerts have been marked as read."
                : "Backend connectivity, sensor availability, reading freshness, and threshold checks are currently clear."
            }
            compact
          />
        ) : (
          <div className="alert-page-list">
            {visibleAlerts.map((alert) => (
              <div
                key={alert.id}
                className={`alert-page-item ${alert.read ? "" : "unread"}`}
              >
                <div className="alert-page-main">
                  <div className="alert-page-title-row">
                    <StatusPill
                      tone={
                        alert.severity === "critical"
                          ? "red"
                          : alert.severity === "warning"
                            ? "amber"
                            : "blue"
                      }
                    >
                      {alert.severity.toUpperCase()}
                    </StatusPill>
                    <strong>{alert.title}</strong>
                    <span className="alert-time">{alert.timeLabel}</span>
                  </div>
                  <p>{alert.detail}</p>
                </div>
                <button
                  className="inline-action-button"
                  onClick={() => toggleAlertRead(alert.id)}
                >
                  {alert.read ? "Mark unread" : "Mark read"}
                </button>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
