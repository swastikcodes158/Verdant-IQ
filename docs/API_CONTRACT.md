# VerdantIQ Frontend ↔ FastAPI API Contract

> **Integration Status:** Proposed contract isolated in [`src/services/adapters.ts`](../src/services/adapters.ts).  
> The adapter layer normalises both `snake_case` (FastAPI/Pydantic default) and `camelCase` field names, as well as wrapped (`{ data: ... }`) or direct payloads, so backend integration remains resilient while schemas are finalised.

Base URL is configured via `VITE_API_BASE_URL` (default: `http://localhost:8000`).

---

## 1. Backend Health

`GET /health`

Used to verify FastAPI availability, latency, and optional SQLite status.

### Expected Response (`200 OK`)

```json
{
  "status": "ok",
  "database": "connected",
  "version": "0.1.0"
}
```

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `status` | `string` | Recommended | Values `"error"`, `"down"`, `"unhealthy"` mark backend offline; any other `200 OK` is treated as healthy. |
| `database` / `db_ok` | `boolean \| string` | Optional | Reported in Sensor Health diagnostics if present. |
| `version` | `string` | Optional | Backend version string. |

---

## 2. Latest Sensor Reading

`GET /api/sensors/latest?plant_id=1`

Returns the most recent capacitive soil moisture reading for the plant.

### Expected Response (`200 OK`)

```json
{
  "id": 42,
  "plant_id": 1,
  "soil_moisture": 38.5,
  "raw_value": 2140,
  "source": "esp32",
  "timestamp": "2026-12-04T06:25:00Z"
}
```

### Empty / No Readings Yet (`404 Not Found` or `null` moisture)

If no reading exists in SQLite yet, returning `404` or omitting `soil_moisture` causes the frontend to enter the honest **`sensor_unavailable`** state (`"Backend connected, awaiting first soil moisture reading from ESP32"`).

### Optional Future Fields (Auto-detected by Adapter)

If future hardware/endpoints populate these fields on `/api/sensors/latest`, the dashboard will automatically display them instead of `"Not connected"`:

- `temperature` (`number`, °C)
- `humidity` (`number`, % RH)
- `light_intensity` (`number`, klx)
- `water_flow_ml` (`number`, mL)
- `pump_active` (`boolean`)
- `calibrated` (`boolean`), `calibration_dry_raw` (`number`), `calibration_wet_raw` (`number`)
- `irrigation_events` (`IrrigationEvent[]`)

---

## 3. Sensor History

`GET /api/sensors/history?plant_id=1&limit=60`

Returns historical timestamped soil moisture readings for the Moisture Trend chart and Analytics calculations.

### Expected Response (`200 OK`)

Array directly, or wrapped under `{ "readings": [...] }` / `{ "history": [...] }` / `{ "data": [...] }`:

```json
{
  "plant_id": 1,
  "total": 3,
  "readings": [
    {
      "id": 40,
      "plant_id": 1,
      "soil_moisture": 41.2,
      "timestamp": "2026-12-04T04:25:00Z",
      "source": "esp32"
    },
    {
      "id": 41,
      "plant_id": 1,
      "soil_moisture": 39.8,
      "timestamp": "2026-12-04T05:25:00Z",
      "source": "esp32"
    },
    {
      "id": 42,
      "plant_id": 1,
      "soil_moisture": 38.5,
      "timestamp": "2026-12-04T06:25:00Z",
      "source": "esp32"
    }
  ]
}
```

> **Note:** Timestamps should be ISO-8601 strings (preferably UTC with `Z` or explicit offset, e.g., `2026-12-04T06:25:00Z`) so the frontend staleness check (`now - timestamp > staleThresholdSec`) is timezone-accurate.

---

## 4. Plant Metadata

`GET /api/plants`

Returns plant metadata for the single-plant MVP (or list of plants).

### Expected Response (`200 OK`)

```json
[
  {
    "id": 1,
    "name": "MVP Test Plant #1",
    "species": "Monstera deliciosa",
    "location": "Lab Bench · Node 1",
    "sensor_label": "Capacitive Soil Moisture Sensor (ESP32)",
    "moisture_threshold": 28,
    "preferred_min": 28,
    "preferred_max": 42
  }
]
```

---

## 5. Ingest Reading (ESP32 → FastAPI Pipeline)

`POST /api/sensors/readings`

Used by ESP32 firmware to publish readings to FastAPI/SQLite. The frontend intentionally does **not** send simulated readings to this endpoint.

```json
{
  "plant_id": 1,
  "soil_moisture": 38.5,
  "source": "esp32"
}
```
