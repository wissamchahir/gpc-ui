import { ChoiceField } from "../choice-field/choice-field.tsx";

const SAMPLES = [
  { value: "0", label: "12" },
  { value: "1", label: "12.5" },
  { value: "2", label: "12.50" },
  { value: "3", label: "12.500" },
];

type DecimalsFieldProperties = {
  label: string;
  value: number | null;
  onChange: (value: number) => void;
};

export function DecimalsField({ label, value, onChange }: DecimalsFieldProperties) {
  return (
    <ChoiceField
      label={label}
      value={String(value ?? 0)}
      options={SAMPLES}
      isMono
      onChange={(next) => onChange(Number(next))}
    />
  );
}
