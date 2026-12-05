export function parseTimestampMs(timestamp: string | null | undefined): number | null {
  if (!timestamp) return null;
  const ms = Date.parse(timestamp);
  return Number.isNaN(ms) ? null : ms;
}

export function getAgeSeconds(timestamp: string | null | undefined, nowMs = Date.now()): number | null {
  const ms = parseTimestampMs(timestamp);
  if (ms === null) return null;
  return Math.max(0, Math.floor((nowMs - ms) / 1000));
}

export function formatRelativeTime(timestamp: string | null | undefined, nowMs = Date.now()): string {
  const ageSec = getAgeSeconds(timestamp, nowMs);
  if (ageSec === null) return "Unknown time";
  if (ageSec < 5) return "Just now";
  if (ageSec < 60) return `${ageSec} sec ago`;
  const mins = Math.floor(ageSec / 60);
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} hr${hours === 1 ? "" : "s"} ago`;
  const days = Math.floor(hours / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
}

export function formatClockTime(timestamp: string | null | undefined): string {
  const ms = parseTimestampMs(timestamp);
  if (ms === null) return "—";
  return new Date(ms).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

export function formatDateTime(timestamp: string | null | undefined): string {
  const ms = parseTimestampMs(timestamp);
  if (ms === null) return "—";
  return new Date(ms).toLocaleString([], {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
  });
}

export function formatMoisture(value: number | null | undefined, digits = 1): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  return Number(value.toFixed(digits)).toString();
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
