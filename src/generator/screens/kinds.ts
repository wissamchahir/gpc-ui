const KNOWN_SCREEN_KINDS = [
  "list",
  "text",
  "steps",
  "picture",
  "graph",
  "grid",
  "table",
  "dashboard",
  "digits",
  "result",
  "profiles",
  "pick",
  "gauge",
  "paged",
  "selector",
  "carousel",
  "progress",
  "spinner",
] as const;

export type ScreenKind = (typeof KNOWN_SCREEN_KINDS)[number];

export const SCREEN_KINDS: readonly string[] = KNOWN_SCREEN_KINDS;

export const SCREEN_OPENERS = [
  "menu",
  "text",
  "steps",
  "picture",
  "graph",
  "gauge",
  "progress",
  "spinner",
  "table",
  "dashboard",
  "profiles",
] as const;

export const LIST_SCREEN_KIND = "list" satisfies ScreenKind;
export const TEXT_SCREEN_KIND = "text" satisfies ScreenKind;
export const TABLE_SCREEN_KIND = "table" satisfies ScreenKind;
export const DASHBOARD_SCREEN_KIND = "dashboard" satisfies ScreenKind;
export const GAUGE_SCREEN_KINDS: readonly string[] = ["gauge", "progress", "spinner"];
