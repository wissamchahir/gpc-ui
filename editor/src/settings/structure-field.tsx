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

const formatValue = (value: Json | undefined): string =>
  value === undefined ? "" : JSON.stringify(value);

export function StructureField({ label, value, onChange }: StructureFieldProperties) {
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const save = () => {
    if (draft === null) return;
    if (draft.trim() === "") {
      onChange(undefined);
      setDraft(null);
      return;
    }
    const parsed = parseJson(draft);
    if (parsed === undefined) {
      setError(INVALID_MESSAGE);
      return;
    }
    onChange(parsed);
    setDraft(null);
    setError(null);
  };
  return (
    <Field label={label} layout="row" labelTarget="control" error={error}>
      <Input
        appearance="code"
        value={draft ?? formatValue(value)}
        onValueChange={setDraft}
        onBlur={save}
        render={<textarea rows={TEXT_ROWS} />}
      />
    </Field>
  );
}
