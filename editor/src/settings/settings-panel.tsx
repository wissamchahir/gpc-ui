import type { ReactNode } from "react";
import { Button } from "../design-system/button/button.tsx";
import { joinClassNames } from "../design-system/class-names.ts";
import { InfoPopover } from "../design-system/info/info-popover.tsx";
import { Panel, PanelHead } from "../design-system/panel/panel.tsx";
import { ScrollArea } from "../design-system/scroll-area/scroll-area.tsx";
import type { Removals } from "../components/removal.ts";
import { formatPath, lastIndexOf, type Path } from "../document/path.ts";
import { MENU_KEY } from "../document/structure.ts";

type PanelProperties = {
  title: string;
  className: string;
  path: Path;
  removals: Removals;
  children: ReactNode;
};

const canRemove = (path: Path): boolean =>
  path[0] === MENU_KEY ? lastIndexOf(path) !== null : path.length > 0;

export function SettingsPanel({ title, className, path, removals, children }: PanelProperties) {
  return (
    <Panel element="aside" label="Settings" className={joinClassNames("settings", className)}>
      <PanelHead title={title}>
        {canRemove(path) && (
          <Button tone="danger" shape="edge" onClick={() => removals.remove(path)}>
            Delete
          </Button>
        )}
      </PanelHead>
      <ScrollArea direction="vertical" className="panel__fill" key={formatPath(path)}>
        <div className="settings__content">
          {children}
          <InfoPopover />
        </div>
      </ScrollArea>
    </Panel>
  );
}
