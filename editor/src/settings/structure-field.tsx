import { useState } from "react";
import { Field } from "../design-system/field/field.tsx";
import { Input } from "../design-system/input/input.tsx";
import { parseJson, type Json } from "../document/json.ts";

const INVALID_MESSAGE = "This isn't valid JSON yet.";
const TEXT_ROWS = 3;

type StructureFieldProperties = {
  label: string;
  value: Json | undefined;
  onChange: (value: Json | undefined) => void;
};

type Editing =
  | { readonly kind: "idle" }
  | { readonly kind: "typing"; readonly draft: string }
  | { readonly kind: "invalid"; readonly draft: string };

const IDLE: Editing = { kind: "idle" };

const formatValue = (value: Json | undefined): string =>
  value === undefined ? "" : JSON.stringify(value);

const readText = (editing: Editing, value: Json | undefined): string =>
  editing.kind === "idle" ? formatValue(value) : editing.draft;

export function StructureField({ label, value, onChange }: StructureFieldProperties) {
  const [editing, setEditing] = useState<Editing>(IDLE);
  const save = () => {
    if (editing.kind === "idle") return;
    if (editing.draft.trim() === "") {
      onChange(undefined);
      setEditing(IDLE);
      return;
    }
    const parsed = parseJson(editing.draft);
    if (parsed === undefined) {
      setEditing({ kind: "invalid", draft: editing.draft });
      return;
    }
    onChange(parsed);
    setEditing(IDLE);
  };
  return (
    <Field
      label={label}
      layout="row"
      labelTarget="control"
      error={editing.kind === "invalid" ? INVALID_MESSAGE : null}
    >
      <Input
        appearance="code"
        value={readText(editing, value)}
        onValueChange={(draft) =>
          setEditing((previous) => ({
            kind: previous.kind === "invalid" ? "invalid" : "typing",
            draft,
          }))
        }
        onBlur={save}
        render={<textarea rows={TEXT_ROWS} />}
      />
    </Field>
  );
}
