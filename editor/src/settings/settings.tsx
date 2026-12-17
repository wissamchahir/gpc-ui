import { useId, type RefObject } from "react";
import type { FocusRequest } from "../app/focus-request.ts";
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
import { readMenuController } from "../document/menu-controller.ts";
import { formatPath, lastIndexOf, readAt, type Path } from "../document/path.ts";
import { MENU_KEY } from "../document/structure.ts";
import type { Editor } from "../document/use-editor.ts";
import type { Problem } from "../build/problem.ts";
import { countText, filterComponentProblems, readOtherMessages } from "./component-problems.ts";
import { EmptySettings } from "./empty-settings.tsx";
import { FieldProblems } from "./field-problems.tsx";
import { Inspector } from "./inspector/inspector.tsx";
import { readText } from "./inspector/read-value.ts";
import { hasSharedFields, HELP } from "./inspector/shared-fields.ts";
import { NameField } from "./name-field.tsx";
import { findSpec } from "./spec/find-spec.ts";
import { SettingName } from "./setting-name.tsx";
import "./settings.css";

type SettingsProperties = {
  editor: Editor;
  removals: Removals;
  focusedOption: FocusRequest<string> | null;
  problems: readonly Problem[];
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
  problems,
  nameInput,
  className,
  onAdd,
}: SettingsProperties) {
  const nameProblemsIdentifier = useId();
  const path = readSelectedPath(editor.selection);
  const kind = path === null ? null : describe(editor.file, path);
  const node = path === null ? undefined : readAt(editor.file, path);
  const spec = kind === null ? null : findSpec(kind.key);
  if (path === null || kind === null || spec === null || !isJsonObject(node))
    return <EmptySettings className={className} onAdd={onAdd} />;
  const identifier = readIdentifier(editor.file, path);
  const here = filterComponentProblems(problems, path);
  const fieldKeys = spec.sections.flatMap((section) => section.fields.map((field) => field.key));
  const placedKeys = [
    ...fieldKeys,
    ...(kind.nameKey === null ? [] : [kind.nameKey]),
    ...(hasSharedFields(kind) ? HELP.keys : []),
  ];
  const otherMessages = readOtherMessages(here, placedKeys);
  const name =
    kind.nameKey === null ? null : { key: kind.nameKey, text: readText(node[kind.nameKey]) };
  const nameReport =
    name === null
      ? null
      : countText(here, { ...name, controller: readMenuController(editor.file) });
  return (
    <Panel element="aside" label="Settings" className={joinClassNames("settings", className)}>
      <PanelHead title={spec.label}>
        {canRemove(path) && (
          <Button tone="danger" shape="edge" onClick={() => removals.remove(path)}>
            Delete
          </Button>
        )}
      </PanelHead>
      <ScrollArea direction="vertical" className="panel__fill" key={formatPath(path)}>
        <div className="settings__content">
          {name !== null && nameReport !== null && (
            <div className="settings__identity">
              <NameField
                editor={editor}
                path={path}
                nameKey={name.key}
                value={name.text}
                placeholder={spec.label}
                isAdded={editor.selection.kind === "added"}
                overflow={nameReport.overflow}
                describedBy={nameReport.messages.length === 0 ? undefined : nameProblemsIdentifier}
                reference={nameInput}
                focusedOption={focusedOption}
              />
              {isSettingKind(kind) && identifier !== null && (
                <SettingName identifier={identifier} />
              )}
              <FieldProblems messages={nameReport.messages} identifier={nameProblemsIdentifier} />
            </div>
          )}
          <FieldProblems messages={otherMessages} className="settings__problems" />
          <Inspector
            editor={editor}
            path={path}
            kind={kind}
            spec={spec}
            node={node}
            focusedOption={focusedOption}
            problems={here}
          />
          <InfoPopover />
        </div>
      </ScrollArea>
    </Panel>
  );
}
