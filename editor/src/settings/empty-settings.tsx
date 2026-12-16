import { Button } from "../design-system/button/button.tsx";
import { joinClassNames } from "../design-system/class-names.ts";
import { Panel, PanelHead } from "../design-system/panel/panel.tsx";
import "./settings.css";

export function EmptySettings({ className, onAdd }: { className: string; onAdd: () => void }) {
  return (
    <Panel element="aside" label="Settings" className={joinClassNames("settings", className)}>
      <PanelHead title="Settings" />
      <div className="settings__empty panel__fill">
        <p className="settings__hint">Pick a component on the left, or add one.</p>
        <Button tone="quiet" shape="inline" onClick={onAdd}>
          Add a component
        </Button>
      </div>
    </Panel>
  );
}
