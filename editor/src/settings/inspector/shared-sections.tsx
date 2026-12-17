import { useId, useState } from "react";
import { IconField } from "../../design-system/icon-field/icon-field.tsx";
import type { IconValue } from "../../design-system/icon-field/icon-choice.ts";
import { IsLabelHidden } from "../../design-system/row/is-label-hidden.ts";
import { Row } from "../../design-system/row/row.tsx";
import { Section } from "../../design-system/section/section.tsx";
import { TextField } from "../../design-system/text-field/text-field.tsx";
import { listSettingReferences } from "../../document/list-setting-references.ts";
import type { JsonObject } from "../../document/json.ts";
import { readMenuController } from "../../document/menu-controller.ts";
import type { MenuFile } from "../../document/menu-file.ts";
import { countText, type ComponentProblem } from "../component-problems.ts";
import { FieldProblems } from "../field-problems.tsx";
import { VisibilityField } from "../fields/visibility/visibility-field.tsx";
import {
  WAITING_FOR_SETTING,
  readVisibility,
  writeVisibility,
  type Visibility,
} from "../fields/visibility/visibility.ts";
import type { Values } from "../translation/values.ts";
import { isAnySet } from "./is-set.ts";
import { readText } from "./read-value.ts";
import { HELP, ICON, VISIBILITY } from "./shared-fields.ts";

const HELP_DESCRIPTION =
  "A short line shown at the bottom of the screen while this row is selected.";
const ALWAYS_VISIBLE: Visibility = { kind: "always" };
const HELP_KEY = "help";
const HELP_PLACEHOLDER = "Hold to change faster";

type SharedSectionsProperties = {
  file: MenuFile;
  node: JsonObject;
  values: Values;
  problems: readonly ComponentProblem[];
  opened: ReadonlySet<string>;
  onOpen: (title: string) => void;
  onClose: (title: string) => void;
  onChange: (changes: Values) => void;
  onClear: (keys: readonly string[]) => void;
};

const readIcon = (value: unknown): IconValue => {
  if (typeof value === "string") return value;
  return Array.isArray(value) ? value.filter((row) => typeof row === "string") : null;
};

export function SharedSections({
  file,
  node,
  values,
  problems,
  opened,
  onOpen,
  onClose,
  onChange,
  onClear,
}: SharedSectionsProperties) {
  const [draft, setDraft] = useState<Visibility>(ALWAYS_VISIBLE);
  const stored = readVisibility(values);
  const visibility = stored.kind === "always" ? draft : stored;
  const changeVisibility = (next: Visibility) => {
    setDraft(next);
    onChange(writeVisibility(next));
  };
  const helpProblemsIdentifier = useId();
  const helpText = readText(values[HELP_KEY]);
  const { overflow: helpOverflow, messages: helpMessages } = countText(problems, {
    key: HELP_KEY,
    text: helpText,
    controller: readMenuController(file),
  });
  const close = (title: string, keys: readonly string[]) => {
    onClose(title);
    onClear(keys);
  };
  return (
    <>
      <Section
        title={VISIBILITY.title}
        isOptional
        isOpen={opened.has(VISIBILITY.title) || isAnySet(node, VISIBILITY.keys)}
        onOpen={() => {
          onOpen(VISIBILITY.title);
          setDraft(WAITING_FOR_SETTING);
        }}
        onClear={() => {
          close(VISIBILITY.title, VISIBILITY.keys);
          setDraft(ALWAYS_VISIBLE);
        }}
      >
        <VisibilityField
          value={visibility}
          settings={listSettingReferences(file)}
          onChange={changeVisibility}
        />
      </Section>
      <Section
        title={HELP.title}
        isOptional
        isOpen={opened.has(HELP.title) || isAnySet(node, HELP.keys)}
        onOpen={() => onOpen(HELP.title)}
        onClear={() => close(HELP.title, HELP.keys)}
      >
        <IsLabelHidden.Provider value>
          <Row label={HELP.title} description={HELP_DESCRIPTION}>
            <TextField
              value={helpText}
              placeholder={HELP_PLACEHOLDER}
              overflow={helpOverflow}
              describedBy={helpMessages.length === 0 ? undefined : helpProblemsIdentifier}
              onChange={(help) => onChange({ help: help === "" ? undefined : help })}
            />
          </Row>
          <FieldProblems
            messages={helpMessages}
            identifier={helpProblemsIdentifier}
            className="inspector__problems"
          />
        </IsLabelHidden.Provider>
      </Section>
      <Section
        title={ICON.title}
        isOptional
        isOpen={opened.has(ICON.title) || isAnySet(node, ICON.keys)}
        onOpen={() => onOpen(ICON.title)}
        onClear={() => close(ICON.title, ICON.keys)}
      >
        <IconField
          value={readIcon(values["icon"])}
          onChange={(icon) => onChange({ icon: icon ?? undefined })}
        />
      </Section>
    </>
  );
}
