import { useEffect, useState } from "react";
import { Card } from "@/components/common/Card";
import { CardHeading } from "@/components/common/CardHeading";
import { StatusPill } from "@/components/common/StatusPill";
import type { VerdantIQState } from "@/hooks/useVerdantIQData";

export function PlantProfilePage({ state }: { state: VerdantIQState }) {
  const { currentPlant, settings, profileOverride, setProfileOverride } = state;

  const [name, setName] = useState(currentPlant.name);
  const [species, setSpecies] = useState(currentPlant.species);
  const [location, setLocation] = useState(currentPlant.location);
  const [notes, setNotes] = useState(currentPlant.notes ?? "");
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setName(currentPlant.name);
    setSpecies(currentPlant.species);
    setLocation(currentPlant.location);
    setNotes(currentPlant.notes ?? "");
  }, [currentPlant.id, currentPlant.name, currentPlant.species, currentPlant.location, currentPlant.notes]);

  const handleSave = (event: React.FormEvent) => {
    event.preventDefault();
    setProfileOverride({
      name: name.trim() || currentPlant.name,
      species: species.trim() || "Single-plant prototype",
      location: location.trim() || "ESP32 Sensor Node 1",
      notes: notes.trim(),
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2500);
  };

  const handleReset = () => {
    setProfileOverride(null);
    setSavedNotice(false);
  };

  return (
    <div className="subpage-stack">
      <div className="dashboard-intro">
        <div>
          <div className="welcome">Plant Profile</div>
          <div className="intro-copy">
            Single-plant MVP metadata and assigned hardware configuration
          </div>
        </div>
      </div>

      <div className="content-grid upper-grid">
        <Card className="subpage-card">
          <CardHeading
            eyebrow="SINGLE-PLANT MVP"
            title="Editable Plant Metadata"
            action={
              <StatusPill tone={currentPlant.fromBackend ? "green" : "neutral"}>
                {currentPlant.fromBackend ? "API + LOCAL" : "LOCAL PROFILE"}
              </StatusPill>
            }
          />
          <form className="settings-form" onSubmit={handleSave}>
            <div className="form-group">
              <label htmlFor="plant-name">Plant name</label>
              <input
                id="plant-name"
                type="text"
                value={name}
                disabled={settings.dataMode === "demo"}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label htmlFor="plant-species">Species / cultivar</label>
              <input
                id="plant-species"
                type="text"
                value={species}
                disabled={settings.dataMode === "demo"}
                onChange={(e) => setSpecies(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label htmlFor="plant-location">Location / setup</label>
              <input
                id="plant-location"
                type="text"
                value={location}
                disabled={settings.dataMode === "demo"}
                onChange={(e) => setLocation(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label htmlFor="plant-notes">Observation notes</label>
              <textarea
                id="plant-notes"
                rows={3}
                value={notes}
                disabled={settings.dataMode === "demo"}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
            {settings.dataMode === "demo" ? (
              <p className="field-help">
                Switch to Live Mode to edit your physical MVP plant profile.
              </p>
            ) : (
              <div className="form-actions">
                <button type="submit" className="primary-button compact-btn">
                  Save profile locally
                </button>
                {profileOverride && (
                  <button
                    type="button"
                    className="inline-action-button"
                    onClick={handleReset}
                  >
                    Clear local overrides
                  </button>
                )}
              </div>
            )}
            {savedNotice && (
              <div className="save-confirmation">
                Plant profile saved to browser storage.
              </div>
            )}
          </form>
        </Card>

        <Card className="subpage-card">
          <CardHeading
            eyebrow="SYSTEM BINDING"
            title="Hardware & Target Parameters"
          />
          <div className="detail-kv-grid">
            <div>
              <span>Plant ID</span>
              <strong>#{currentPlant.numericId}</strong>
            </div>
            <div>
              <span>Metadata source</span>
              <strong>
                {currentPlant.fromBackend
                  ? "GET /api/plants"
                  : "Default MVP config (backend empty/offline)"}
              </strong>
            </div>
            <div>
              <span>Assigned sensor</span>
              <strong>{currentPlant.sensorLabel}</strong>
            </div>
            <div>
              <span>Preferred moisture range</span>
              <strong>
                {settings.preferredRange[0]}–{settings.preferredRange[1]}%
              </strong>
            </div>
            <div>
              <span>Irrigation threshold</span>
              <strong>{settings.moistureThreshold}%</strong>
            </div>
            <div>
              <span>Health score</span>
              <strong>Not calculated in MVP</strong>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
