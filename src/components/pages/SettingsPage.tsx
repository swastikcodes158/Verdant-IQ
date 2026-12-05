import { useState } from "react";
import { Card } from "@/components/common/Card";
import { CardHeading } from "@/components/common/CardHeading";
import { StatusPill } from "@/components/common/StatusPill";
import { DEFAULT_API_BASE_URL, resolveApiBaseUrl } from "@/config/env";
import type { VerdantIQState } from "@/hooks/useVerdantIQData";
import { getBackendHealth } from "@/services/sensorService";

export function SettingsPage({ state }: { state: VerdantIQState }) {
  const { settings, updateSettings, resetSettings, setDataMode, apiBaseUrl } = state;

  const [apiInput, setApiInput] = useState(settings.apiBaseUrlOverride);
  const [testResult, setTestResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [testing, setTesting] = useState(false);

  const handleTestConnection = async () => {
    const candidate = resolveApiBaseUrl(apiInput);
    setTesting(true);
    setTestResult(null);
    try {
      const res = await getBackendHealth(candidate);
      setTestResult({
        ok: res.ok,
        message: res.ok
          ? `Connected to ${candidate}/health (${res.latencyMs} ms)`
          : `Backend responded with status "${res.statusText}"`,
      });
    } catch (err) {
      setTestResult({
        ok: false,
        message: err instanceof Error ? err.message : "Connection failed",
      });
    } finally {
      setTesting(false);
    }
  };

  const handleSaveApiUrl = () => {
    updateSettings({ apiBaseUrlOverride: apiInput.trim().replace(/\/+$/, "") });
    setTestResult(null);
  };

  const updateRangeMin = (minVal: number) => {
    const nextMin = Math.max(0, Math.min(90, minVal));
    const nextMax = Math.max(nextMin + 5, settings.preferredRange[1]);
    updateSettings({ preferredRange: [nextMin, nextMax] });
  };

  const updateRangeMax = (maxVal: number) => {
    const nextMax = Math.max(10, Math.min(100, maxVal));
    const nextMin = Math.min(settings.preferredRange[0], nextMax - 5);
    updateSettings({ preferredRange: [Math.max(0, nextMin), nextMax] });
  };

  return (
    <div className="subpage-stack">
      <div className="dashboard-intro">
        <div>
          <div className="welcome">System Settings</div>
          <div className="intro-copy">
            Configure data mode, FastAPI endpoint, threshold rules, and polling intervals
          </div>
        </div>
        <button
          className="inline-action-button"
          onClick={() => {
            resetSettings();
            setApiInput("");
            setTestResult(null);
          }}
        >
          Reset defaults
        </button>
      </div>

      <div className="content-grid upper-grid">
        <Card className="subpage-card">
          <CardHeading
            eyebrow="DATA SOURCE & BACKEND"
            title="Connection & Data Mode"
            action={
              <StatusPill tone={settings.dataMode === "demo" ? "amber" : "green"}>
                {settings.dataMode === "demo" ? "DEMO MODE" : "LIVE MODE"}
              </StatusPill>
            }
          />
          <div className="settings-form">
            <div className="form-group">
              <label>Operating mode</label>
              <div className="segmented-control">
                <button
                  type="button"
                  className={settings.dataMode === "live" ? "active" : ""}
                  onClick={() => setDataMode("live")}
                >
                  Live Data (FastAPI)
                </button>
                <button
                  type="button"
                  className={settings.dataMode === "demo" ? "active" : ""}
                  onClick={() => setDataMode("demo")}
                >
                  Demo Data (Sample)
                </button>
              </div>
              <p className="field-help">
                Live Data connects directly to the FastAPI backend and never silently falls back to demo values.
              </p>
            </div>

            <div className="form-group">
              <label htmlFor="api-base-url">
                API Base URL (env default: <code>{DEFAULT_API_BASE_URL}</code>)
              </label>
              <div className="input-with-button">
                <input
                  id="api-base-url"
                  type="url"
                  placeholder={DEFAULT_API_BASE_URL}
                  value={apiInput}
                  onChange={(e) => setApiInput(e.target.value)}
                />
                <button
                  type="button"
                  className="inline-action-button"
                  onClick={handleSaveApiUrl}
                >
                  Apply
                </button>
                <button
                  type="button"
                  className="inline-action-button"
                  onClick={handleTestConnection}
                  disabled={testing}
                >
                  {testing ? "Testing..." : "Test /health"}
                </button>
              </div>
              <p className="field-help">Active base URL: {apiBaseUrl}</p>
              {testResult && (
                <div className={testResult.ok ? "save-confirmation" : "error-callout"}>
                  {testResult.message}
                </div>
              )}
            </div>
          </div>
        </Card>

        <Card className="subpage-card">
          <CardHeading
            eyebrow="MONITORING & THRESHOLDS"
            title="Irrigation & Polling Preferences"
          />
          <div className="settings-form">
            <div className="form-group">
              <div className="range-header">
                <label htmlFor="settings-threshold">Moisture irrigation threshold</label>
                <strong>{settings.moistureThreshold}%</strong>
              </div>
              <input
                id="settings-threshold"
                type="range"
                min={5}
                max={85}
                value={settings.moistureThreshold}
                onChange={(e) =>
                  updateSettings({ moistureThreshold: Number(e.target.value) })
                }
              />
            </div>

            <div className="two-col-inputs">
              <div className="form-group">
                <label htmlFor="range-min">Preferred min (%)</label>
                <input
                  id="range-min"
                  type="number"
                  min={0}
                  max={90}
                  value={settings.preferredRange[0]}
                  onChange={(e) => updateRangeMin(Number(e.target.value))}
                />
              </div>
              <div className="form-group">
                <label htmlFor="range-max">Preferred max (%)</label>
                <input
                  id="range-max"
                  type="number"
                  min={10}
                  max={100}
                  value={settings.preferredRange[1]}
                  onChange={(e) => updateRangeMax(Number(e.target.value))}
                />
              </div>
            </div>

            <div className="two-col-inputs">
              <div className="form-group">
                <label htmlFor="poll-interval">Polling interval</label>
                <select
                  id="poll-interval"
                  value={settings.pollingIntervalMs}
                  onChange={(e) =>
                    updateSettings({ pollingIntervalMs: Number(e.target.value) })
                  }
                >
                  <option value={5000}>Every 5 seconds</option>
                  <option value={10000}>Every 10 seconds (Default)</option>
                  <option value={15000}>Every 15 seconds</option>
                  <option value={30000}>Every 30 seconds</option>
                  <option value={60000}>Every 60 seconds</option>
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="stale-threshold">Stale reading limit</label>
                <select
                  id="stale-threshold"
                  value={settings.staleThresholdSec}
                  onChange={(e) =>
                    updateSettings({ staleThresholdSec: Number(e.target.value) })
                  }
                >
                  <option value={30}>30 seconds</option>
                  <option value={60}>1 minute</option>
                  <option value={120}>2 minutes (Default)</option>
                  <option value={300}>5 minutes</option>
                </select>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
