import { useState } from "react";
import { DataModeBanner } from "@/components/common/DataModeBanner";
import { Icon } from "@/components/common/Icon";
import { IrrigationStatusCard } from "@/components/dashboard/IrrigationStatusCard";
import { MoistureTrendCard } from "@/components/dashboard/MoistureTrendCard";
import { PlantStatusCard } from "@/components/dashboard/PlantStatusCard";
import { PredictionCard } from "@/components/dashboard/PredictionCard";
import { RecentEventsCard } from "@/components/dashboard/RecentEventsCard";
import { SensorGrid } from "@/components/dashboard/SensorGrid";
import { SystemConditionsCard } from "@/components/dashboard/SystemConditionsCard";
import { SystemDecisionCard } from "@/components/dashboard/SystemDecisionCard";
import { WaterConsumptionCard } from "@/components/dashboard/WaterConsumptionCard";
import { Sidebar } from "@/components/layout/Sidebar";
import { Topbar } from "@/components/layout/Topbar";
import { AlertsPage } from "@/components/pages/AlertsPage";
import { AnalyticsPage } from "@/components/pages/AnalyticsPage";
import { IrrigationPage } from "@/components/pages/IrrigationPage";
import { LiveMonitoringPage } from "@/components/pages/LiveMonitoringPage";
import { PlantProfilePage } from "@/components/pages/PlantProfilePage";
import { SensorHealthPage } from "@/components/pages/SensorHealthPage";
import { SettingsPage } from "@/components/pages/SettingsPage";
import { WaterUsagePage } from "@/components/pages/WaterUsagePage";
import { useVerdantIQData } from "@/hooks/useVerdantIQData";
import type { NavPage } from "@/types";
import { formatRelativeTime } from "@/utils/formatters";

function App() {
  const [navOpen, setNavOpen] = useState(false);
  const [activePage, setActivePage] = useState<NavPage>("Dashboard");
  const state = useVerdantIQData();

  const {
    settings,
    setDataMode,
    apiBaseUrl,
    connectionStatus,
    isLoading,
    isRefreshing,
    lastSyncedAt,
    lastError,
    refreshNow,
    currentPlant,
    availablePlants,
    selectPlant,
    latestReading,
    currentMoisture,
    activeThreshold,
    activePreferredRange,
    activeHistory,
    activeEvents,
    recommendation,
    dryingAnalysis,
    alerts,
    unreadAlertCount,
    toggleAlertRead,
    markAllAlertsRead,
    demoState,
  } = state;

  const navigate = (page: NavPage) => {
    setActivePage(page);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const statusIndicatorText = (() => {
    if (settings.dataMode === "demo") return "Demo Data · Sample dataset active";
    if (isLoading) return "Connecting to FastAPI backend...";
    switch (connectionStatus) {
      case "connected_live":
        return latestReading
          ? `Live data · Updated ${formatRelativeTime(latestReading.timestamp)}`
          : "Live data · Connected";
      case "connected_stale":
        return latestReading
          ? `Stale reading · Last update ${formatRelativeTime(latestReading.timestamp)}`
          : "Stale reading";
      case "sensor_unavailable":
        return "Backend online · Awaiting sensor reading";
      case "backend_unavailable":
      default:
        return "Backend offline · Check FastAPI server";
    }
  })();

  const renderPage = () => {
    switch (activePage) {
      case "Live Monitoring":
        return <LiveMonitoringPage state={state} />;
      case "Irrigation":
        return <IrrigationPage state={state} />;
      case "Analytics":
        return <AnalyticsPage state={state} />;
      case "Plant Profile":
        return <PlantProfilePage state={state} />;
      case "Water Usage":
        return <WaterUsagePage state={state} />;
      case "Alerts":
        return <AlertsPage state={state} />;
      case "Sensor Health":
        return <SensorHealthPage state={state} />;
      case "Settings":
        return <SettingsPage state={state} />;
      case "Dashboard":
      default:
        return (
          <>
            <div className="dashboard-intro">
              <div>
                <div className="welcome">
                  {settings.dataMode === "demo"
                    ? "Plant Monitoring Overview · Demo"
                    : "Plant Monitoring Overview"}
                </div>
                <div className="intro-copy">
                  {settings.dataMode === "demo"
                    ? `Viewing sample dataset for ${currentPlant.name}.`
                    : `Single-plant MVP telemetry for ${currentPlant.name}.`}
                </div>
              </div>
              <div className="updated">
                <span
                  className={`status-dot ${
                    connectionStatus === "connected_live"
                      ? ""
                      : connectionStatus === "backend_unavailable"
                        ? "offline"
                        : "amber"
                  }`}
                />
                {statusIndicatorText}
              </div>
            </div>

            {isLoading && settings.dataMode === "live" && (
              <div className="loading-bar" role="status">
                Fetching latest sensor telemetry from {apiBaseUrl}...
              </div>
            )}

            <PlantStatusCard
              plant={currentPlant}
              moisture={currentMoisture}
              preferredRange={activePreferredRange}
              threshold={activeThreshold}
              connectionStatus={connectionStatus}
              dataMode={settings.dataMode}
              latestReading={latestReading}
            />

            <div className="section-heading">
              <div>
                <div className="section-title">Live conditions</div>
                <div className="section-subtitle">
                  {settings.dataMode === "demo"
                    ? "Simulated sensor channels (Demo Mode)"
                    : "Capacitive soil moisture sensor active; unattached MVP channels marked unavailable"}
                </div>
              </div>
              <button
                className="text-button"
                onClick={() => navigate("Live Monitoring")}
              >
                View live monitoring <Icon name="chevron" size={15} />
              </button>
            </div>

            <SensorGrid
              dataMode={settings.dataMode}
              connectionStatus={connectionStatus}
              moisture={currentMoisture}
              preferredRange={activePreferredRange}
              threshold={activeThreshold}
              latestReading={latestReading}
              demoPreset={demoState.preset}
              demoPumpOn={demoState.pumpOn}
              demoWateringDuration={demoState.wateringDuration}
              demoWateringAmount={demoState.wateringAmount}
              demoAddedWater={demoState.addedWater}
              demoEventCount={activeEvents.length}
            />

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

              <SystemDecisionCard
                recommendation={recommendation}
                connectionStatus={connectionStatus}
                dataMode={settings.dataMode}
                moisture={currentMoisture}
                preferredRange={activePreferredRange}
                history={activeHistory}
                onNavigate={navigate}
              />
            </div>

            <MoistureTrendCard
              dataMode={settings.dataMode}
              connectionStatus={connectionStatus}
              moisture={currentMoisture}
              preferredRange={activePreferredRange}
              threshold={activeThreshold}
              history={activeHistory}
              events={activeEvents}
              analysis={dryingAnalysis}
            />

            <div className="content-grid lower-grid">
              <WaterConsumptionCard
                dataMode={settings.dataMode}
                latestReading={latestReading}
                demoPreset={demoState.preset}
                demoAddedWater={demoState.addedWater}
              />

              <PredictionCard
                dataMode={settings.dataMode}
                moisture={currentMoisture}
                threshold={activeThreshold}
                demoPreset={demoState.preset}
                analysis={dryingAnalysis}
              />

              <SystemConditionsCard
                dataMode={settings.dataMode}
                connectionStatus={connectionStatus}
                latestReading={latestReading}
                alertCount={alerts.length}
                onNavigate={navigate}
              />
            </div>

            <RecentEventsCard
              dataMode={settings.dataMode}
              events={activeEvents}
              onNavigate={navigate}
            />
          </>
        );
    }
  };

  return (
    <div className="app-shell">
      <Sidebar
        open={navOpen}
        onClose={() => setNavOpen(false)}
        activePage={activePage}
        onNavigate={navigate}
        unreadCount={unreadAlertCount}
        connectionStatus={connectionStatus}
        dataMode={settings.dataMode}
        lastSyncedAt={lastSyncedAt}
      />

      <div className="page">
        <Topbar
          activePage={activePage}
          onOpenMobileNav={() => setNavOpen(true)}
          onNavigate={navigate}
          currentPlant={currentPlant}
          availablePlants={availablePlants}
          onSelectPlant={selectPlant}
          alerts={alerts}
          unreadCount={unreadAlertCount}
          onToggleAlertRead={toggleAlertRead}
          onMarkAllRead={markAllAlertsRead}
          dataMode={settings.dataMode}
          onSwitchDataMode={setDataMode}
          connectionStatus={connectionStatus}
        />

        <main className="dashboard">
          <DataModeBanner
            dataMode={settings.dataMode}
            connectionStatus={connectionStatus}
            apiBaseUrl={apiBaseUrl}
            lastSyncedAt={lastSyncedAt}
            readingTimestamp={latestReading?.timestamp ?? null}
            isRefreshing={isRefreshing}
            lastError={lastError}
            onSwitchMode={setDataMode}
            onRefresh={refreshNow}
          />

          {renderPage()}

          <footer>
            VerdantIQ Smart Plant System <span>•</span>{" "}
            {settings.dataMode === "demo"
              ? "Demo Data Mode (Sample dataset)"
              : "ESP32 + FastAPI + SQLite Integration Ready"}
          </footer>
        </main>
      </div>
    </div>
  );
}

export default App;
