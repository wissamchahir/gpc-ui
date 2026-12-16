import type { Zen } from "gpc-ui/simulator/index.ts";
import type { RefObject } from "react";
import { Divider } from "../design-system/divider/divider.tsx";
import { IconButton } from "../design-system/icon-button/icon-button.tsx";
import { IconToggleGroup } from "../design-system/icon-toggle-group/icon-toggle-group.tsx";
import type { MenuFile } from "../document/menu-file.ts";
import { PAD_BUTTONS } from "./buttons.ts";
import { MODE_KEYS, type Mode } from "./mode.ts";
import { openMenu } from "./simulator.ts";
import "./sidebar.css";

const MODES = [
  { value: "select", label: "Select", icon: "select", hint: MODE_KEYS.select.toUpperCase() },
  { value: "play", label: "Play", icon: "play", hint: MODE_KEYS.play.toUpperCase() },
] as const;
const SELECT_MODE_NOTE = "Play to use";

type SidebarProperties = {
  mode: Mode;
  zen: RefObject<Zen | null>;
  file: MenuFile;
  onModeChange: (mode: Mode) => void;
  onRestart: () => void;
};

export function Sidebar({ mode, zen, file, onModeChange, onRestart }: SidebarProperties) {
  const isPlaying = mode === "play";
  const run = (action: () => void) => () => {
    if (isPlaying) action();
  };
  const describe = (label: string) => (isPlaying ? label : `${label} · ${SELECT_MODE_NOTE}`);
  return (
    <div className="sidebar" role="group" aria-label="Screen tools">
      <IconToggleGroup label="Screen mode" value={mode} options={MODES} onChange={onModeChange} />
      <Divider />
      <div className="sidebar__group" role="group" aria-label="Controller buttons">
        {PAD_BUTTONS.map((pad) => (
          <IconButton
            key={pad.button}
            shape="square"
            side="right"
            icon={pad.icon}
            label={pad.label}
            tooltip={describe(pad.label)}
            hint={pad.hint}
            aria-disabled={!isPlaying}
            onClick={run(() => zen.current?.tap(pad.button))}
          />
        ))}
      </div>
      <div className="sidebar__group sidebar__group--end">
        <IconButton
          shape="square"
          side="right"
          icon="menu"
          label="Open menu"
          tooltip={describe("Open menu")}
          aria-disabled={!isPlaying}
          onClick={run(() => {
            if (zen.current !== null) openMenu(zen.current, file);
          })}
        />
        <IconButton
          shape="square"
          side="right"
          icon="restart"
          label="Restart"
          tooltip={describe("Restart")}
          aria-disabled={!isPlaying}
          onClick={run(onRestart)}
        />
      </div>
    </div>
  );
}
