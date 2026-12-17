import { IconButton } from "../design-system/icon-button/icon-button.tsx";
import type { IconName } from "../design-system/icon/paths.ts";
import { formatPanelHint, type PanelTarget } from "./shortcuts.ts";
import type { Panels } from "./use-panels.ts";
import type { PanelName } from "./visibility.ts";
import "./panel-toggles.css";

type PanelToggle = { readonly name: PanelName; readonly label: string; readonly icon: IconName };

const PANEL_TOGGLES: readonly PanelToggle[] = [
  { name: "components", label: "Show components", icon: "left-panel" },
  { name: "script", label: "Show script", icon: "bottom-panel" },
  { name: "settings", label: "Show settings", icon: "right-panel" },
];

type ToggleButtonProperties = {
  label: string;
  icon: IconName;
  target: PanelTarget;
  isPressed: boolean;
  panels: Panels;
};

function ToggleButton({ label, icon, target, isPressed, panels }: ToggleButtonProperties) {
  return (
    <IconButton
      shape="cell"
      side="right"
      icon={icon}
      label={label}
      hint={formatPanelHint(target)}
      aria-pressed={isPressed}
      onClick={() => panels.toggle(target)}
    />
  );
}

export function PanelToggles({ panels }: { panels: Panels }) {
  return (
    <nav className="panel-toggles" aria-label="Panels">
      {PANEL_TOGGLES.map(({ name, label, icon }) => (
        <ToggleButton
          key={name}
          label={label}
          icon={icon}
          target={name}
          isPressed={!panels.hidden.has(name)}
          panels={panels}
        />
      ))}
      <ToggleButton
        label="Hide all panels"
        icon="frame"
        target="every"
        isPressed={panels.isEveryHidden}
        panels={panels}
      />
    </nav>
  );
}
