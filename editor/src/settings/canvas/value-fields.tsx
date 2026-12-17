import type { ValuePart } from "gpc-ui/generator/canvas/schema.ts";
import type { Problem } from "gpc-ui/generator/menu/problem.ts";
import { ReferenceField } from "../../design-system/reference-field/reference-field.tsx";
import { Row } from "../../design-system/row/row.tsx";
import { Select } from "../../design-system/select/select.tsx";
import { listSettingReferences } from "../../document/list-setting-references.ts";
import type { MenuFile } from "../../document/menu-file.ts";
import type { OptionChanges } from "../../document/set-options.ts";
import { Notes } from "./notes.tsx";

const SOURCES = [
  { value: "script", label: "Script name" },
  { value: "profile", label: "Profile name" },
  { value: "setting", label: "Setting" },
] as const;

type ValueProperties = {
  part: ValuePart;
  file: MenuFile;
  notes: readonly Problem[];
  onChange: (changes: OptionChanges) => void;
};

export function ValueFields({ part, file, notes, onChange }: ValueProperties) {
  const settings = listSettingReferences(file);
  const sources =
    settings.length || part.source === "setting"
      ? SOURCES
      : SOURCES.filter(({ value }) => value !== "setting");
  const changeSource = (source: ValuePart["source"] | null) => {
    if (!source || source === part.source) return;
    onChange({ source, setting: source === "setting" ? settings[0]?.value : undefined });
  };
  return (
    <>
      <Row label="Source" labelTarget="select">
        <Select
          value={part.source}
          options={sources}
          placeholder="Choose a source"
          onChange={changeSource}
        />
      </Row>
      <Notes notes={notes} field="source" />
      {part.source === "setting" && (
        <>
          <Row label="Setting" labelTarget="select">
            <ReferenceField
              value={
                settings.find(({ value }) => value.toLowerCase() === part.setting.toLowerCase())
                  ?.value ?? null
              }
              options={settings}
              placeholder="Choose a setting"
              onChange={(setting) => {
                if (setting) onChange({ setting });
              }}
            />
          </Row>
          <Notes notes={notes} field="setting" />
        </>
      )}
    </>
  );
}
