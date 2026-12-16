import type { RefObject } from "react";
import type { OptionFocus } from "../app/option-focus.ts";
import { describe, readDisplayName } from "../catalog/describe.ts";
import { isSettingKind } from "../catalog/kinds.ts";
import { Accordion } from "../design-system/accordion/accordion.tsx";
import { Button } from "../design-system/button/button.tsx";
import { joinClassNames } from "../design-system/class-names.ts";
import { Heading } from "../design-system/heading/heading.tsx";
import { Panel, PanelHead } from "../design-system/panel/panel.tsx";
import { ScrollArea } from "../design-system/scroll-area/scroll-area.tsx";
import type { Removals } from "../components/removal.ts";
import { readSelectedPath } from "../document/editor.ts";
import { readIdentifier } from "../document/identifiers.ts";
import type { MenuFile } from "../document/menu-file.ts";
import { formatPath, lastIndexOf, readAt, type Path } from "../document/path.ts";
import { MENU_KEY } from "../document/structure.ts";
import type { Editor } from "../document/use-editor.ts";
import { EmptySettings } from "./empty-settings.tsx";
import { NameField } from "./name-field.tsx";
import { Options } from "./options.tsx";
import { countSetOptions, listSections } from "./sections.ts";
import { SettingName } from "./setting-name.tsx";
import "./settings.css";

const INITIAL_ACCORDION_KEY = "initial";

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

function openTitles(
  file: MenuFile,
  path: Path,
  focusedOption: OptionFocus | null,
): readonly string[] {
  const sections = listSections(file, path);
  const focused = sections.filter(
    (section) => focusedOption !== null && section.keys.includes(focusedOption.key),
  );
  const opened = focused.length > 0 ? focused : sections.slice(0, 1);
  return opened.map((section) => section.title);
}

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
  if (path === null || kind === null || readAt(editor.file, path) === undefined)
    return <EmptySettings className={className} onAdd={onAdd} />;
  const identifier = readIdentifier(editor.file, path);
  const sections = listSections(editor.file, path).map((section) => {
    const count = countSetOptions(editor.file, path, section.keys);
    return {
      title: section.title,
      note: count > 0 ? `${count} set` : null,
      content: (
        <Options editor={editor} path={path} keys={section.keys} focusedOption={focusedOption} />
      ),
    };
  });
  return (
    <Panel element="aside" label="Settings" className={joinClassNames("settings", className)}>
      <PanelHead title={kind.label}>
        {canRemove(path) && (
          <Button tone="danger" onClick={() => removals.remove(path)}>
            Delete
          </Button>
        )}
      </PanelHead>
      <ScrollArea direction="vertical" className="panel__fill" key={formatPath(path)}>
        <div className="settings__content">
          <div className="settings__identity">
            <Heading element="h3">{readDisplayName(editor.file, path)}</Heading>
            <NameField
              editor={editor}
              path={path}
              isAdded={editor.selection.kind === "added"}
              reference={nameInput}
            />
            {isSettingKind(kind) && identifier !== null && <SettingName identifier={identifier} />}
          </div>
          <Accordion
            key={focusedOption?.timestamp ?? INITIAL_ACCORDION_KEY}
            sections={sections}
            openTitles={openTitles(editor.file, path, focusedOption)}
          />
        </div>
      </ScrollArea>
    </Panel>
  );
}
