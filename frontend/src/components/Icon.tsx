import type { CSSProperties } from "react";
export type IconName =
  | "map"
  | "layers"
  | "source"
  | "energy"
  | "pathway"
  | "deposition"
  | "pin"
  | "crosshair"
  | "book"
  | "data"
  | "chevron"
  | "close"
  | "info"
  | "check"
  | "search"
  | "filter"
  | "download"
  | "grid"
  | "clock"
  | "warning"
  | "lock"
  | "external"
  | "menu"
  | "chat"
  | "send"
  | "replay"
  | "copy"
  | "user"
  | "target"
  | "settings"
  | "github"
  | "linkedin";
const paths: Record<IconName, React.ReactNode> = {
  user: (
    <>
      <circle cx="12" cy="7" r="4" />
      <path d="M4 21v-2a8 8 0 0 1 16 0v2" />
    </>
  ),
  map: (
    <>
      <path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3Z" />
      <path d="M9 3v15M15 6v15" />
    </>
  ),
  layers: (
    <>
      <path d="m12 3 10 5-10 5L2 8Z" />
      <path d="m2 12 10 5 10-5M2 16l10 5 10-5" />
    </>
  ),
  source: (
    <>
      <path d="M4 18h16M6 14l6-10 6 10ZM9 18l3-5 3 5" />
    </>
  ),
  energy: <path d="m13 2-9 12h7l-1 8L20 9h-7Z" />,
  pathway: (
    <>
      <path d="M5 3v4c0 6 14 4 14 10v4M19 3v4c0 6-14 4-14 10v4" />
      <circle cx="12" cy="12" r="2" />
    </>
  ),
  deposition: (
    <>
      <path d="m3 9 9 5 9-5M3 14l9 5 9-5M12 3v7M9 7l3 3 3-3" />
    </>
  ),
  pin: (
    <>
      <path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z" />
      <circle cx="12" cy="10" r="2.5" />
    </>
  ),
  crosshair: (
    <>
      <circle cx="12" cy="12" r="7" />
      <circle cx="12" cy="12" r="2" />
      <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
    </>
  ),
  book: (
    <>
      <path d="M12 5c-3-3-7-3-10-2v16c3-1 7-1 10 2 3-3 7-3 10-2V3c-3-1-7-1-10 2ZM12 5v16" />
    </>
  ),
  data: (
    <>
      <ellipse cx="12" cy="5" rx="8" ry="3" />
      <path d="M4 5v14c0 4 16 4 16 0V5M4 12c0 4 16 4 16 0" />
    </>
  ),
  chevron: <path d="m9 5 7 7-7 7" />,
  close: <path d="m6 6 12 12M6 18 18 6" />,
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v6M12 7h.01" />
    </>
  ),
  check: <path d="m5 12 4 4L19 6" />,
  search: (
    <>
      <circle cx="10" cy="10" r="6.5" />
      <path d="m15 15 6 6" />
    </>
  ),
  filter: (
    <>
      <path d="M4 6h16M7 12h10M10 18h4" />
      <circle cx="8" cy="6" r="2" fill="currentColor" />
    </>
  ),
  download: (
    <>
      <path d="M12 3v12m-4-4 4 4 4-4M4 16v5h16v-5" />
    </>
  ),
  grid: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <path d="M9 3v18M15 3v18M3 9h18M3 15h18" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v6l4 2" />
    </>
  ),
  warning: (
    <>
      <path d="m12 3 10 18H2Z" />
      <path d="M12 9v5M12 17h.01" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="10" width="14" height="11" rx="2" />
      <path d="M8 10V6a4 4 0 0 1 8 0v4M12 14v3" />
    </>
  ),
  external: (
    <>
      <path d="M14 3h7v7m0-7-11 11M10 3H3v18h18v-7" />
    </>
  ),
  chat: (
    <>
      <path d="M4 4h16v12H9l-5 4Z" />
      <path d="M8 8h8M8 12h5" />
    </>
  ),
  send: (
    <>
      <path d="m3 11 18-8-8 18-2-8Z" />
      <path d="m11 13 10-10" />
    </>
  ),
  replay: (
    <>
      <path d="M4 8a8 8 0 1 1-1 7M4 3v5h5" />
    </>
  ),
  copy: (
    <>
      <rect x="8" y="8" width="12" height="13" rx="2" />
      <path d="M16 8V3H3v13h5" />
    </>
  ),
  target: (
    <>
      <circle cx="12" cy="12" r="8" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="12" cy="12" r=".7" fill="currentColor" />
    </>
  ),
  settings: <><circle cx="12" cy="12" r="3"/><path d="M10 3h4l.6 2.2 2 .9 2-1.1 2 3.5-1.6 1.7.2 2.4 1.7 1.5-2 3.5-2.2-.6-2 1.2-.4 2.3h-4l-.4-2.3-2-1.2-2.2.6-2-3.5 1.7-1.5.2-2.4L3.4 8.5l2-3.5 2 1.1 2-.9Z"/></>,
  github: <path d="M9 19c-4 .9-4-2-5-2m10 4v-3.9c0-1.1-.4-1.8-1-2.1 3.3-.4 6.8-1.6 6.8-7A5.5 5.5 0 0 0 18.3 4 5.1 5.1 0 0 0 18.2.3S17 0 14 2.1a13.4 13.4 0 0 0-7 0C4 0 2.8.3 2.8.3A5.1 5.1 0 0 0 2.7 4a5.5 5.5 0 0 0-1.5 4c0 5.4 3.5 6.6 6.8 7-.6.3-1 1.1-1 2.1V21" />,
  linkedin: <><rect x="4" y="4" width="16" height="16" rx="2" /><path d="M8 10v6M8 7.5v.01M12 16v-3.2a2.8 2.8 0 0 1 5.6 0V16M12 10v6" /></>,
  menu: <path d="M4 6h16M4 12h16M4 18h16" />,
};
export function Icon({
  name,
  size = 18,
  className = "",
  style,
}: {
  name: IconName;
  size?: number;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      style={style}
    >
      {paths[name]}
    </svg>
  );
}
export function BrandMark() {
  return (
    <svg width="30" height="30" viewBox="0 0 36 36" aria-hidden="true">
      <rect width="36" height="36" rx="8" fill="var(--accent, #2d507a)" />
      <path
        d="m6 25 8-14 5 8 4-6 7 12Z"
        fill="none"
        stroke="white"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="m14 11 2 14m7-12-4 12"
        stroke="white"
        strokeOpacity=".55"
        fill="none"
      />
    </svg>
  );
}
