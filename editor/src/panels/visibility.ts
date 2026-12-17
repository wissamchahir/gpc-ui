export type PanelName = "components" | "script" | "settings";

const PANEL_NAMES: readonly PanelName[] = ["components", "script", "settings"];

export type Visibility =
  | { readonly kind: "chosen"; readonly hidden: ReadonlySet<PanelName> }
  | { readonly kind: "cleared"; readonly hiddenBefore: ReadonlySet<PanelName> };

const NONE_HIDDEN: ReadonlySet<PanelName> = new Set();
const ALL_HIDDEN: ReadonlySet<PanelName> = new Set(PANEL_NAMES);

export const EVERY_PANEL_SHOWN: Visibility = { kind: "chosen", hidden: NONE_HIDDEN };

export function findHidden(visibility: Visibility): ReadonlySet<PanelName> {
  switch (visibility.kind) {
    case "chosen":
      return visibility.hidden;
    case "cleared":
      return ALL_HIDDEN;
    default: {
      const unhandled: never = visibility;
      return unhandled;
    }
  }
}

export const isEveryPanelHidden = (visibility: Visibility): boolean =>
  findHidden(visibility).size === PANEL_NAMES.length;

export function togglePanel(visibility: Visibility, name: PanelName): Visibility {
  const hidden = new Set(findHidden(visibility));
  if (hidden.has(name)) hidden.delete(name);
  else hidden.add(name);
  return { kind: "chosen", hidden };
}

export function showPanel(visibility: Visibility, name: PanelName): Visibility {
  if (!findHidden(visibility).has(name)) return visibility;
  return togglePanel(visibility, name);
}

export function toggleEveryPanel(visibility: Visibility): Visibility {
  if (visibility.kind === "cleared") return { kind: "chosen", hidden: visibility.hiddenBefore };
  if (isEveryPanelHidden(visibility)) return EVERY_PANEL_SHOWN;
  return { kind: "cleared", hiddenBefore: visibility.hidden };
}
