import type { PanelName } from "./visibility.ts";

export type PanelTarget = PanelName | "every";

type PanelShortcut = { readonly code: string; readonly symbol: string; readonly hasAlt: boolean };

const PANEL_SHORTCUTS: Readonly<Record<PanelTarget, PanelShortcut>> = {
  components: { code: "KeyB", symbol: "B", hasAlt: false },
  script: { code: "KeyJ", symbol: "J", hasAlt: false },
  settings: { code: "KeyB", symbol: "B", hasAlt: true },
  every: { code: "Period", symbol: ".", hasAlt: false },
};

const PANEL_TARGETS = Object.keys(PANEL_SHORTCUTS).filter(
  (target): target is PanelTarget => target in PANEL_SHORTCUTS,
);

export function findPanelTarget(code: string, hasAlt: boolean): PanelTarget | null {
  return (
    PANEL_TARGETS.find(
      (target) =>
        PANEL_SHORTCUTS[target].code === code && PANEL_SHORTCUTS[target].hasAlt === hasAlt,
    ) ?? null
  );
}

export function formatPanelHint(target: PanelTarget): string {
  const { symbol, hasAlt } = PANEL_SHORTCUTS[target];
  return `${hasAlt ? "⌥" : ""}⌘${symbol}`;
}
