import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/common/Icon";
import { StatusPill } from "@/components/common/StatusPill";
import type { ConnectionStatus, DataMode, NavPage, Plant, SystemAlert } from "@/types";

export function Topbar({
  activePage,
  onOpenMobileNav,
  onNavigate,
  currentPlant,
  availablePlants,
  onSelectPlant,
  alerts,
  unreadCount,
  onToggleAlertRead,
  onMarkAllRead,
  dataMode,
  onSwitchDataMode,
  connectionStatus,
}: {
  activePage: NavPage;
  onOpenMobileNav: () => void;
  onNavigate: (page: NavPage) => void;
  currentPlant: Plant;
  availablePlants: Plant[];
  onSelectPlant: (id: string) => void;
  alerts: SystemAlert[];
  unreadCount: number;
  onToggleAlertRead: (id: string) => void;
  onMarkAllRead: () => void;
  dataMode: DataMode;
  onSwitchDataMode: (mode: DataMode) => void;
  connectionStatus: ConnectionStatus;
}) {
  const [openMenu, setOpenMenu] = useState<"plants" | "notifications" | "profile" | null>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const closeMenus = (event: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        setOpenMenu(null);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpenMenu(null);
    };
    document.addEventListener("mousedown", closeMenus);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", closeMenus);
      document.removeEventListener("keydown", handleKey);
    };
  }, []);

  const navigateAndClose = (page: NavPage) => {
    setOpenMenu(null);
    onNavigate(page);
  };

  return (
    <header className="topbar">
      <div className="header-title">
        <button
          className="icon-button mobile-menu"
          aria-label="Open navigation"
          onClick={onOpenMobileNav}
        >
          <Icon name="menu" />
        </button>
        <div>
          <div className="page-title">
            {activePage === "Dashboard" ? "Plant Intelligence Dashboard" : activePage}
          </div>
          <div className="page-subtitle">
            {activePage === "Dashboard"
              ? "Capacitive soil moisture monitoring & threshold irrigation"
              : `VerdantIQ · ${currentPlant.name}`}
          </div>
        </div>
      </div>

      <div className="header-actions" ref={popoverRef}>
        <div className="mode-toggle" role="group" aria-label="Data mode switch">
          <button
            type="button"
            className={`mode-toggle-btn ${dataMode === "live" ? "active" : ""}`}
            onClick={() => onSwitchDataMode("live")}
          >
            Live
          </button>
          <button
            type="button"
            className={`mode-toggle-btn ${dataMode === "demo" ? "active" : ""}`}
            onClick={() => onSwitchDataMode("demo")}
          >
            Demo
          </button>
        </div>

        <div className="popover-anchor">
          <button
            className="plant-selector"
            aria-expanded={openMenu === "plants"}
            onClick={() => setOpenMenu(openMenu === "plants" ? null : "plants")}
          >
            <div className="plant-avatar">
              <Icon name="plant" size={19} />
            </div>
            <div>
              <div className="selector-label">
                {dataMode === "demo" ? "DEMO PLANT" : "MVP PLANT"}
              </div>
              <div className="selector-value">{currentPlant.name}</div>
            </div>
            <Icon name="chevron" size={16} />
          </button>
          {openMenu === "plants" && (
            <div className="popover plant-popover">
              <div className="popover-heading">
                <strong>{dataMode === "demo" ? "Select demo plant" : "Monitored plant"}</strong>
                <span>
                  {dataMode === "demo"
                    ? `${availablePlants.length} sample presets`
                    : "Single-plant MVP"}
                </span>
              </div>
              {availablePlants.map((plant) => (
                <button
                  className={`plant-option ${plant.id === currentPlant.id ? "selected" : ""}`}
                  key={plant.id}
                  onClick={() => {
                    onSelectPlant(plant.id);
                    setOpenMenu(null);
                  }}
                >
                  <span className="plant-option-icon">
                    <Icon name="plant" size={18} />
                  </span>
                  <span>
                    <strong>{plant.name}</strong>
                    <small>{plant.location}</small>
                  </span>
                  <StatusPill
                    tone={
                      dataMode === "demo"
                        ? "amber"
                        : connectionStatus === "connected_live"
                          ? "green"
                          : "neutral"
                    }
                  >
                    {dataMode === "demo"
                      ? "DEMO"
                      : plant.fromBackend
                        ? "API"
                        : "MVP"}
                  </StatusPill>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="popover-anchor">
          <button
            className="icon-button notification"
            aria-label={`Alerts and notifications, ${unreadCount} unread`}
            aria-expanded={openMenu === "notifications"}
            onClick={() => setOpenMenu(openMenu === "notifications" ? null : "notifications")}
          >
            <Icon name="bell" size={20} />
            {unreadCount > 0 && <span className="notification-count">{unreadCount}</span>}
          </button>
          {openMenu === "notifications" && (
            <div className="popover notification-popover">
              <div className="popover-heading">
                <strong>{dataMode === "demo" ? "Demo Notifications" : "System Alerts"}</strong>
                {alerts.length > 0 && <button onClick={onMarkAllRead}>Mark all read</button>}
              </div>
              <div className="notification-list">
                {alerts.length === 0 ? (
                  <div className="popover-empty">
                    No active system alerts. Sensor and backend checks are nominal.
                  </div>
                ) : (
                  alerts.map((item) => (
                    <button
                      className={`notification-item ${item.read ? "" : "unread"}`}
                      key={item.id}
                      onClick={() => onToggleAlertRead(item.id)}
                    >
                      <span className="notification-status" />
                      <span>
                        <strong>{item.title}</strong>
                        <small>{item.detail}</small>
                        <em>
                          {item.timeLabel} · {item.read ? "Mark unread" : "Mark read"}
                        </em>
                      </span>
                    </button>
                  ))
                )}
              </div>
              <div className="popover-footer">
                <button onClick={() => navigateAndClose("Alerts")}>View all alerts</button>
              </div>
            </div>
          )}
        </div>

        <div className="popover-anchor">
          <button
            className="profile"
            aria-expanded={openMenu === "profile"}
            onClick={() => setOpenMenu(openMenu === "profile" ? null : "profile")}
          >
            <div className="profile-avatar">VI</div>
            <div className="profile-info">
              <div className="profile-name">VerdantIQ MVP</div>
              <div className="profile-role">
                {dataMode === "demo" ? "Demo Environment" : "ESP32 Node #1"}
              </div>
            </div>
          </button>
          {openMenu === "profile" && (
            <div className="popover profile-popover">
              <div className="account-summary">
                <div className="profile-avatar">VI</div>
                <span>
                  <strong>VerdantIQ Project</strong>
                  <small>B.Tech Smart Irrigation MVP</small>
                </span>
              </div>
              <button onClick={() => navigateAndClose("Plant Profile")}>
                <Icon name="plant" size={17} />
                Plant profile
              </button>
              <button onClick={() => navigateAndClose("Sensor Health")}>
                <Icon name="sensor" size={17} />
                Sensor &amp; API health
              </button>
              <button onClick={() => navigateAndClose("Settings")}>
                <Icon name="settings" size={17} />
                System settings
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
