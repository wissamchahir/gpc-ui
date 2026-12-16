import { useState } from "react";
import { IconField } from "../../design-system/icon-field/icon-field.tsx";
import type { IconValue } from "../../design-system/icon-field/icon-choice.ts";
import { IsLabelHidden } from "../../design-system/row/is-label-hidden.ts";
import { Row } from "../../design-system/row/row.tsx";
import { Section } from "../../design-system/section/section.tsx";
import { TextField } from "../../design-system/text-field/text-field.tsx";
import { listSettingReferences } from "../../document/list-setting-references.ts";
import type { JsonObject } from "../../document/json.ts";
import type { MenuFile } from "../../document/menu-file.ts";
import { VisibilityField } from "../fields/visibility/visibility-field.tsx";
import {
  WAITING_FOR_SETTING,
  readVisibility,
  writeVisibility,
  type Visibility,
} from "../fields/visibility/visibility.ts";
import type { Values } from "../translation/values.ts";
import { isAnySet } from "./is-set.ts";

const VISIBILITY_TITLE = "Visibility";
const HELP_TITLE = "Help line";
const ICON_TITLE = "Icon";
const VISIBILITY_KEYS = ["when", "whenHelp", "only", "onlyHelp"] as const;
const HELP_KEYS = ["help"] as const;
const ICON_KEYS = ["icon"] as const;
const HELP_DESCRIPTION =
  "A short line shown at the bottom of the screen while this row is selected.";
const ALWAYS_VISIBLE: Visibility = { kind: "always" };
const HELP_PLACEHOLDER = "Hold to change faster";

type SharedSectionsProperties = {
  file: MenuFile;
  node: JsonObject;
  values: Values;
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
  const close = (title: string, keys: readonly string[]) => {
    onClose(title);
    onClear(keys);
  };
  return (
    <>
      <Section
        title={VISIBILITY_TITLE}
        isOptional
        isOpen={opened.has(VISIBILITY_TITLE) || isAnySet(node, VISIBILITY_KEYS)}
        onOpen={() => {
          onOpen(VISIBILITY_TITLE);
          setDraft(WAITING_FOR_SETTING);
        }}
        onClear={() => {
          close(VISIBILITY_TITLE, VISIBILITY_KEYS);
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
        title={HELP_TITLE}
        isOptional
        isOpen={opened.has(HELP_TITLE) || isAnySet(node, HELP_KEYS)}
        onOpen={() => onOpen(HELP_TITLE)}
        onClear={() => close(HELP_TITLE, HELP_KEYS)}
      >
        <IsLabelHidden.Provider value>
          <Row label={HELP_TITLE} description={HELP_DESCRIPTION}>
            <TextField
              value={typeof values["help"] === "string" ? values["help"] : ""}
              placeholder={HELP_PLACEHOLDER}
              onChange={(help) => onChange({ help: help === "" ? undefined : help })}
            />
          </Row>
        </IsLabelHidden.Provider>
      </Section>
      <Section
        title={ICON_TITLE}
        isOptional
        isOpen={opened.has(ICON_TITLE) || isAnySet(node, ICON_KEYS)}
        onOpen={() => onOpen(ICON_TITLE)}
        onClear={() => close(ICON_TITLE, ICON_KEYS)}
      >
        <IconField
          value={readIcon(values["icon"])}
          onChange={(icon) => onChange({ icon: icon ?? undefined })}
        />
      </Section>
    </>
  );
}
