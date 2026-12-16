import { NumberField as BaseNumberField } from "@base-ui/react/number-field";
import "./number-field.css";

export type NumberBounds = {
  readonly minimum: number | undefined;
  readonly maximum: number | undefined;
  readonly step: number;
};

type NumberFieldProperties = {
  label: string;
  value: number | null;
  bounds: NumberBounds;
  placeholder: string;
  onChange: (value: number | null) => void;
  className?: string;
};

export function NumberField({
  label,
  value,
  bounds,
  placeholder,
  onChange,
  className,
}: NumberFieldProperties) {
  return (
    <BaseNumberField.Root
      className={className}
      value={value}
      onValueChange={onChange}
      min={bounds.minimum}
      max={bounds.maximum}
      step={bounds.step}
    >
      <BaseNumberField.Group className="number-field">
        <BaseNumberField.Input
          className="number-field__input"
          aria-label={label}
          placeholder={placeholder}
        />
      </BaseNumberField.Group>
    </BaseNumberField.Root>
  );
}
