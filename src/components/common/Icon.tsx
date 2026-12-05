import type { ReactNode } from "react";

export type IconName =
  | "activity"
  | "alert"
  | "analytics"
  | "bell"
  | "chevron"
  | "dashboard"
  | "droplet"
  | "humidity"
  | "irrigation"
  | "leaf"
  | "light"
  | "menu"
  | "plant"
  | "pump"
  | "refresh"
  | "sensor"
  | "settings"
  | "temperature"
  | "trend"
  | "water"
  | "x";

const iconPaths: Record<IconName, ReactNode> = {
  activity: <path d="M3 12h4l2-7 4 14 2-7h6" />,
  alert: (
    <>
      <path d="M10.3 3.6 2.8 17a2 2 0 0 0 1.7 3h15a2 2 0 0 0 1.7-3L13.7 3.6a2 2 0 0 0-3.4 0Z" />
      <path d="M12 9v4M12 17h.01" />
    </>
  ),
  analytics: <path d="M4 19V9M10 19V5M16 19v-7M22 19H2" />,
  bell: (
    <>
      <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
      <path d="M10 21h4" />
    </>
  ),
  chevron: <path d="m9 18 6-6-6-6" />,
  dashboard: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <rect x="14" y="14" width="7" height="7" rx="1" />
    </>
  ),
  droplet: <path d="M12 2s6 6.4 6 12a6 6 0 0 1-12 0c0-5.6 6-12 6-12Z" />,
  humidity: (
    <>
      <path d="M8 3S3 8.3 3 13a5 5 0 0 0 10 0C13 8.3 8 3 8 3Z" />
      <path d="M17 7s-3 3.3-3 6a3 3 0 0 0 6 0c0-2.7-3-6-3-6Z" />
    </>
  ),
  irrigation: (
    <>
      <path d="M4 18h16M6 18v-6h12v6M9 12V8h6v4" />
      <path d="M12 4v4M5 5l3 3M19 5l-3 3" />
    </>
  ),
  leaf: (
    <>
      <path d="M20 4c-7 0-13 3-13 9a5 5 0 0 0 5 5c6 0 8-7 8-14Z" />
      <path d="M4 21c2-5 6-9 12-12" />
    </>
  ),
  light: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </>
  ),
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  plant: (
    <>
      <path d="M12 22V9" />
      <path d="M12 13C8 13 5 10 5 6c4 0 7 3 7 7ZM12 17c4 0 7-3 7-7-4 0-7 3-7 7Z" />
    </>
  ),
  pump: (
    <>
      <path d="M5 20V9h11v11M8 9V5h5v4M16 13h3l2 2v5h-5" />
      <path d="M8 14h5" />
    </>
  ),
  refresh: (
    <>
      <path d="M21 12a9 9 0 1 1-2.64-6.36" />
      <path d="M21 3v6h-6" />
    </>
  ),
  sensor: (
    <>
      <circle cx="12" cy="12" r="2" />
      <path d="M8.5 8.5a5 5 0 0 0 0 7M15.5 8.5a5 5 0 0 1 0 7M5.6 5.6a9 9 0 0 0 0 12.8M18.4 5.6a9 9 0 0 1 0 12.8" />
    </>
  ),
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-2.8 2.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6v.2h-4V21a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1L4.2 17l.1-.1a1.7 1.7 0 0 0 .3-1.9A1.7 1.7 0 0 0 3 14H2.8v-4H3a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9L4.2 7 7 4.2l.1.1A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-1.6v-.2h4V3a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1L19.8 7l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.6 1h.2v4H21a1.7 1.7 0 0 0-1.6 1Z" />
    </>
  ),
  temperature: (
    <>
      <path d="M14 14.8V5a4 4 0 0 0-8 0v9.8a6 6 0 1 0 8 0Z" />
      <path d="M10 8v8" />
    </>
  ),
  trend: <path d="m3 17 6-6 4 4 8-9M16 6h5v5" />,
  water: (
    <>
      <path d="M4 18c2-2 4-2 6 0s4 2 6 0 4-2 6 0M4 13c2-2 4-2 6 0s4 2 6 0 4-2 6 0" />
      <path d="M12 3s3 3.2 3 6a3 3 0 0 1-6 0c0-2.8 3-6 3-6Z" />
    </>
  ),
  x: <path d="m6 6 12 12M18 6 6 18" />,
};

export function Icon({ name, size = 20, className = "" }: { name: IconName; size?: number; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={`icon ${className}`.trim()}
      fill="none"
      height={size}
      viewBox="0 0 24 24"
      width={size}
    >
      {iconPaths[name]}
    </svg>
  );
}
