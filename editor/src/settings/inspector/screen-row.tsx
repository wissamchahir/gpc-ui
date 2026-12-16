import { ReferenceField } from "../../design-system/reference-field/reference-field.tsx";
import { Row } from "../../design-system/row/row.tsx";
import { listScreenReferences } from "../../document/list-screen-references.ts";
import type { MenuFile } from "../../document/menu-file.ts";
import { formatPath, type Path } from "../../document/path.ts";
import type { Field } from "../spec/field.ts";
import { MESSAGES } from "../spec/messages.ts";
import { readChoice } from "./read-value.ts";

type ScreenField = Extract<Field, { control: "screen" }>;

type ScreenRowProperties = {
  field: ScreenField;
  file: MenuFile;
  value: unknown;
  onChange: (target: Path | null) => void;
};

export function ScreenRow({ field, file, value, onChange }: ScreenRowProperties) {
  const targets = listScreenReferences(file, field.kindKey);
  const stored = readChoice(value);
  const selected = targets.find((target) => stored !== null && target.identifier === stored);
  const isMissing = stored !== null && selected === undefined;
  return (
    <Row
      label={field.label}
      description={field.description}
      labelTarget="select"
      error={isMissing ? MESSAGES.missingScreen : null}
    >
      <ReferenceField
        value={selected === undefined ? null : formatPath(selected.path)}
        options={targets.map((target) => ({ value: formatPath(target.path), label: target.label }))}
        placeholder={field.placeholder}
        onChange={(next) =>
          onChange(targets.find((target) => formatPath(target.path) === next)?.path ?? null)
        }
      />
    </Row>
  );
}
