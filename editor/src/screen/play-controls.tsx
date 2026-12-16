import type { Zen } from "gpc-ui/simulator/index.ts";
import type { RefObject } from "react";
import { Button } from "../design-system/button/button.tsx";
import type { MenuFile } from "../document/menu-file.ts";
import { PAD_BUTTONS } from "./buttons.ts";
import { openMenu } from "./simulator.ts";

type PlayControlsProperties = {
  zen: RefObject<Zen | null>;
  file: MenuFile;
  onRestart: () => void;
};

export function PlayControls({ zen, file, onRestart }: PlayControlsProperties) {
  return (
    <div className="display__controls">
      <div className="display__pads" role="group" aria-label="Controller buttons">
        {PAD_BUTTONS.map((pad) => (
          <Button
            key={pad.button}
            tone="raised"
            className="display__pad"
            onClick={() => zen.current?.tap(pad.button)}
          >
            {pad.label}
          </Button>
        ))}
      </div>
      <div className="display__actions">
        <Button
          tone="quiet"
          onClick={() => {
            if (zen.current !== null) openMenu(zen.current, file);
          }}
        >
          Open menu
        </Button>
        <Button tone="quiet" onClick={onRestart}>
          Restart
        </Button>
      </div>
    </div>
  );
}
