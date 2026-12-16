import { Button } from "../design-system/button/button.tsx";
import { joinClassNames } from "../design-system/class-names.ts";
import { Heading } from "../design-system/heading/heading.tsx";
import { Panel } from "../design-system/panel/panel.tsx";
import "./settings.css";

export function EmptySettings({ className, onAdd }: { className: string; onAdd: () => void }) {
  return (
    <Panel element="aside" label="Settings" className={joinClassNames("settings", className)}>
      <div className="settings__empty">
        <Heading element="h2">Nothing selected</Heading>
        <p>Pick a component on the left, or add one.</p>
        <Button tone="primary" className="settings__add" onClick={onAdd}>
          Add a component
        </Button>
      </div>
    </Panel>
  );
}
