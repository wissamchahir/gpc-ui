import { NumberField, type NumberBounds } from "../design-system/number-field/number-field.tsx";
import type { Json } from "../document/json.ts";
import { DEFAULT_PLACEHOLDER } from "./default-placeholder.ts";

type NumberInputProperties = {
  label: string;
  value: number | null;
  bounds: NumberBounds;
  onChange: (value: Json | undefined) => void;
};

export function NumberInput({ label, value, bounds, onChange }: NumberInputProperties) {
  return (
    <NumberField
      label={label}
      value={value}
      bounds={bounds}
      placeholder={DEFAULT_PLACEHOLDER}
      onChange={(next) => onChange(next ?? undefined)}
    />
  );
}
