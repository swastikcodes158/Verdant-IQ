import { Icon, type IconName } from "@/components/common/Icon";
import type { ConnectionStatus, DataMode, NavPage } from "@/types";
import { formatRelativeTime } from "@/utils/formatters";

export const NAV_ITEMS: { label: NavPage; icon: IconName }[] = [
  { label: "Dashboard", icon: "dashboard" },
  { label: "Live Monitoring", icon: "activity" },
  { label: "Irrigation", icon: "irrigation" },
  { label: "Analytics", icon: "analytics" },
  { label: "Plant Profile", icon: "plant" },
  { label: "Water Usage", icon: "water" },
  { label: "Alerts", icon: "alert" },
  { label: "Sensor Health", icon: "sensor" },
  { label: "Settings", icon: "settings" },
];

export function Sidebar({
  open,
  onClose,
  activePage,
  onNavigate,
  unreadCount,
  connectionStatus,
  dataMode,
  lastSyncedAt,
}: {
  open: boolean;
  onClose: () => void;
  activePage: NavPage;
  onNavigate: (page: NavPage) => void;
  unreadCount: number;
  connectionStatus: ConnectionStatus;
  dataMode: DataMode;
  lastSyncedAt: string | null;
}) {
  const statusDisplay = (() => {
    if (dataMode === "demo") {
      return {
        dotClass: "amber",
        label: "Demo Data Mode",
        meta: "Sample dataset · Not live",
      };
    }
    switch (connectionStatus) {
      case "connected_live":
        return {
          dotClass: "pulse",
          label: "Backend Connected",
          meta: lastSyncedAt ? `Synced ${formatRelativeTime(lastSyncedAt)}` : "Live polling active",
        };
      case "connected_stale":
        return {
          dotClass: "amber",
          label: "Sensor Data Stale",
          meta: lastSyncedAt ? `Synced ${formatRelativeTime(lastSyncedAt)}` : "Awaiting new reading",
        };
      case "sensor_unavailable":
        return {
          dotClass: "amber",
          label: "Awaiting Sensor",
          meta: "Backend online · No readings",
        };
      case "backend_unavailable":
      default:
        return {
          dotClass: "offline",
          label: "Backend Offline",
          meta: "FastAPI unreachable",
        };
    }
  })();

  return (
    <>
      <button
        className={`sidebar-scrim ${open ? "show" : ""}`}
        aria-label="Close navigation"
        onClick={onClose}
      />
      <aside className={`sidebar ${open ? "open" : ""}`}>
        <div className="brand">
          <div className="brand-mark">
            <Icon name="leaf" size={22} />
          </div>
          <div>
            <div className="brand-name">VerdantIQ</div>
            <div className="brand-sub">SMART PLANT SYSTEM</div>
          </div>
          <button
            className="icon-button sidebar-close"
            aria-label="Close navigation"
            onClick={onClose}
          >
            <Icon name="x" />
          </button>
        </div>

        <nav className="navigation" aria-label="Main navigation">
          <div className="nav-caption">WORKSPACE</div>
          {NAV_ITEMS.slice(0, 8).map((item) => (
            <button
              className={`nav-item ${item.label === activePage ? "active" : ""}`}
              key={item.label}
              onClick={() => {
                onNavigate(item.label);
                onClose();
              }}
            >
              <Icon name={item.icon} size={19} />
              <span>{item.label}</span>
              {item.label === "Alerts" && unreadCount > 0 && (
                <span className="nav-badge">{unreadCount}</span>
              )}
            </button>
          ))}
          <div className="nav-divider" />
          {NAV_ITEMS.slice(8).map((item) => (
            <button
              className={`nav-item ${item.label === activePage ? "active" : ""}`}
              key={item.label}
              onClick={() => {
                onNavigate(item.label);
                onClose();
              }}
            >
              <Icon name={item.icon} size={19} />
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-system">
          <div className="system-row">
            <span className={`status-dot ${statusDisplay.dotClass}`} />
            <span>{statusDisplay.label}</span>
          </div>
          <div className="system-meta">{statusDisplay.meta}</div>
        </div>
      </aside>
    </>
  );
}
