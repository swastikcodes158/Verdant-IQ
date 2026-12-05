# VerdantIQ — Smart Plant Monitoring & Adaptive Irrigation Frontend

Frontend dashboard for the **VerdantIQ** B.Tech multidisciplinary project: a data-driven smart plant monitoring and threshold-based irrigation advisory system.

## System Architecture

```text
Plant soil
  → Capacitive soil moisture sensor
  → ESP32 firmware (Wi-Fi / HTTP POST /api/sensors/readings)
  → FastAPI backend + SQLite database
  → HTTP GET (/health, /api/sensors/latest, /api/sensors/history, /api/plants)
  → React 19 + TypeScript + Vite 8 Dashboard
```

## MVP Hardware & Data Honesty Scope

The initial physical prototype consists of **one plant + one capacitive soil moisture sensor + one ESP32**.

- **Soil Moisture** is the active live sensor channel.
- **Temperature, Humidity, Light Intensity, and Water Flow** display `"Not connected"` / `"N/A"` unless real backend telemetry is provided.
- **Pump Control** is disabled in Live Mode (`"Hardware control not connected"`) because pump actuation endpoints are not connected in the MVP.
- **Irrigation Recommendations** use transparent, configurable **rule-based threshold logic** (`moisture < threshold`).
- **Plant Health Score** is marked `"Not calculated"` (never fabricated from soil moisture alone).
- **Adaptive Prediction** displays `"Insufficient data"` until repeated moisture readings and post-watering recovery cycles are logged.

## Live Mode vs. Demo Mode

- **Live Data Mode (Default):** Polls the FastAPI backend every 10 seconds (configurable in **Settings**). Distinguishes:
  1. `connected_live` — Backend reachable and fresh sensor reading received
  2. `connected_stale` — Backend reachable, reading older than configured stale limit
  3. `backend_unavailable` — Backend unreachable / HTTP error / timeout
  4. `sensor_unavailable` — Backend reachable, no readings stored yet
- **Demo Data Mode:** Preserves the original 3-plant sample dataset and simulated manual pump controls behind an explicit `"DEMO DATA"` banner for UI testing without hardware. Live Mode never silently falls back to Demo Data.

## Getting Started

### 1. Install Dependencies

```bash
pnpm install
# or
npm install
```

### 2. Configure Environment

Copy `.env.example` to `.env` and set the FastAPI backend URL:

```bash
cp .env.example .env
```

`.env.example`:

```env
VITE_API_BASE_URL=http://localhost:8000
```

> Note: Ensure your FastAPI backend enables CORS for the frontend origin (e.g., `http://localhost:8443` or `http://localhost:5173`).

### 3. Run Development Server

```bash
npm run dev
```

### 4. Type Check & Production Build

```bash
npx tsc --noEmit
npm run build
```

## Project Structure

```text
src/
  components/
    common/        # Icon, Card, CardHeading, StatusPill, EmptyState, DataModeBanner
    dashboard/     # PlantStatusCard, SensorGrid, IrrigationStatusCard, SystemDecisionCard, etc.
    layout/        # Sidebar, Topbar
    pages/         # LiveMonitoringPage, IrrigationPage, AnalyticsPage, PlantProfilePage,
                   # WaterUsagePage, AlertsPage, SensorHealthPage, SettingsPage
    sensors/       # MoistureChart (dynamic Y-axis, real timestamps, empty/single-point states)
  config/          # Environment & default settings (src/config/env.ts)
  data/            # Isolated sample dataset for Demo Mode only (src/data/demoData.ts)
  hooks/           # useLocalStorage, useVerdantIQData
  services/        # api.ts, adapters.ts, sensorService.ts
  types/           # Shared TypeScript interfaces
  utils/           # formatters.ts, moistureLogic.ts
docs/
  API_CONTRACT.md  # Proposed FastAPI <-> Frontend API contract and adapter mapping
```
