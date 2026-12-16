import type { RefObject } from "react";
import type { OptionFocus } from "../app/option-focus.ts";
import { describe } from "../catalog/describe.ts";
import { isSettingKind } from "../catalog/kinds.ts";
import { Button } from "../design-system/button/button.tsx";
import { joinClassNames } from "../design-system/class-names.ts";
import { InfoPopover } from "../design-system/info/info-popover.tsx";
import { Panel, PanelHead } from "../design-system/panel/panel.tsx";
import { ScrollArea } from "../design-system/scroll-area/scroll-area.tsx";
import type { Removals } from "../components/removal.ts";
import { readSelectedPath } from "../document/editor.ts";
import { readIdentifier } from "../document/identifiers.ts";
import { isJsonObject } from "../document/json.ts";
import { formatPath, lastIndexOf, readAt, type Path } from "../document/path.ts";
import { MENU_KEY } from "../document/structure.ts";
import type { Editor } from "../document/use-editor.ts";
import { EmptySettings } from "./empty-settings.tsx";
import { Inspector } from "./inspector/inspector.tsx";
import { NameField } from "./name-field.tsx";
import { findSpec } from "./spec/find-spec.ts";
import { SettingName } from "./setting-name.tsx";
import "./settings.css";

type SettingsProperties = {
  editor: Editor;
  removals: Removals;
  focusedOption: OptionFocus | null;
  nameInput: RefObject<HTMLInputElement | null>;
  className: string;
  onAdd: () => void;
};

const canRemove = (path: Path): boolean =>
  path[0] === MENU_KEY ? lastIndexOf(path) !== null : path.length > 0;

export function Settings({
  editor,
  removals,
  focusedOption,
  nameInput,
  className,
  onAdd,
}: SettingsProperties) {
  const path = readSelectedPath(editor.selection);
  const kind = path === null ? null : describe(editor.file, path);
  const node = path === null ? undefined : readAt(editor.file, path);
  const spec = kind === null ? null : findSpec(kind.key);
  if (path === null || kind === null || spec === null || !isJsonObject(node))
    return <EmptySettings className={className} onAdd={onAdd} />;
  const identifier = readIdentifier(editor.file, path);
  return (
    <Panel element="aside" label="Settings" className={joinClassNames("settings", className)}>
      <PanelHead title={spec.label}>
        {canRemove(path) && (
          <Button tone="danger" onClick={() => removals.remove(path)}>
            Delete
          </Button>
        )}
      </PanelHead>
      <ScrollArea direction="vertical" className="panel__fill" key={formatPath(path)}>
        <div className="settings__content">
          {kind.nameKey !== null && (
            <div className="settings__identity">
              <NameField
                editor={editor}
                path={path}
                placeholder={spec.label}
                isAdded={editor.selection.kind === "added"}
                reference={nameInput}
                focusedOption={focusedOption}
              />
              {isSettingKind(kind) && identifier !== null && (
                <SettingName identifier={identifier} />
              )}
            </div>
          )}
          <Inspector
            editor={editor}
            path={path}
            kind={kind}
            spec={spec}
            node={node}
            focusedOption={focusedOption}
          />
          <InfoPopover />
        </div>
      </ScrollArea>
    </Panel>
  );
}
