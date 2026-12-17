import { useId, type RefObject } from "react";
import type { FocusRequest } from "../app/focus-request.ts";
import { describe } from "../catalog/describe.ts";
import { isSettingKind } from "../catalog/kinds.ts";
import { LABELS } from "../canvas/templates.ts";
import { PartInspector } from "./canvas/part-inspector.tsx";
import { SettingsPanel } from "./settings-panel.tsx";
import type { Removals } from "../components/removal.ts";
import { readSelectedPath } from "../document/editor.ts";
import { readIdentifier } from "../document/identifiers.ts";
import { isJsonObject } from "../document/json.ts";
import { readMenuController } from "../document/menu-controller.ts";
import { readAt } from "../document/path.ts";
import type { Editor } from "../document/use-editor.ts";
import type { Problem } from "../build/problem.ts";
import { filterComponentProblems, countText, readOtherMessages } from "./component-problems.ts";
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
  const entry = editor.canvas?.selected;
  if (entry)
    return (
      <SettingsPanel
        title={entry.given ? LABELS[entry.given.kind] : "Unknown part"}
        path={entry.path}
        className={className}
        removals={removals}
      >
        <PartInspector editor={editor} entry={entry} />
      </SettingsPanel>
    );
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
    <SettingsPanel title={spec.label} path={path} className={className} removals={removals}>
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
          {isSettingKind(kind) && identifier !== null && <SettingName identifier={identifier} />}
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
    </SettingsPanel>
  );
}
