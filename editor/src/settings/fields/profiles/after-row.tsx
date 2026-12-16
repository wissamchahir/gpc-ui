import { Row } from "../../../design-system/row/row.tsx";
import { Select } from "../../../design-system/select/select.tsx";
import { AFTER_OPTIONS } from "./after-options.ts";
import { DEFAULT_AFTER } from "./profiles.ts";

const DEFAULT_LABEL = AFTER_OPTIONS.find((option) => option.value === DEFAULT_AFTER)?.label ?? "";

type AfterRowProperties = {
  label: string;
  description: string;
  value: string | undefined;
  onChange: (value: string | undefined) => void;
};

export function AfterRow({ label, description, value, onChange }: AfterRowProperties) {
  return (
    <Row label={label} description={description} labelTarget="select">
      <Select
        value={value ?? DEFAULT_AFTER}
        options={AFTER_OPTIONS}
        placeholder={DEFAULT_LABEL}
        onChange={(next) => onChange(next === DEFAULT_AFTER ? undefined : (next ?? undefined))}
      />
    </Row>
  );
}
