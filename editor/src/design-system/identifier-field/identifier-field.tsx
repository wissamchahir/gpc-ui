import { TextField } from "../text-field/text-field.tsx";
import { toIdentifier } from "./to-identifier.ts";

type IdentifierFieldProperties = {
  value: string;
  placeholder: string;
  label?: string;
  onChange: (value: string) => void;
};

export function IdentifierField({
  value,
  placeholder,
  label,
  onChange,
}: IdentifierFieldProperties) {
  return (
    <TextField
      value={value}
      placeholder={placeholder}
      label={label}
      isMono
      onChange={(text) => onChange(toIdentifier(text))}
    />
  );
}
