import { NumberField as BaseNumberField } from "@base-ui/react/number-field";
import { getLargeStep } from "./large-step.ts";
import "../box/box.css";
import "./number-field.css";

type NumberFieldProperties = {
  label?: string | undefined;
  value: number | null;
  placeholder: string;
  prefix?: string | undefined;
  suffix?: string | undefined;
  minimum?: number | undefined;
  maximum?: number | undefined;
  step?: number | undefined;
  onChange: (value: number | null) => void;
};

export function NumberField({
  label,
  value,
  placeholder,
  prefix,
  suffix,
  minimum,
  maximum,
  step = 1,
  onChange,
}: NumberFieldProperties) {
  return (
    <BaseNumberField.Root
      className="number-field"
      value={value}
      min={minimum}
      max={maximum}
      step={step}
      largeStep={getLargeStep(step)}
      onValueChange={onChange}
    >
      <BaseNumberField.Group className="box">
        {prefix !== undefined && (
          <BaseNumberField.ScrubArea className="box__affix box__affix--start number-field__scrub">
            {prefix}
          </BaseNumberField.ScrubArea>
        )}
        <BaseNumberField.Input
          className="box__input box__input--mono"
          aria-label={label}
          placeholder={placeholder}
        />
        {suffix !== undefined && (
          <span className="box__affix" aria-hidden="true">
            {suffix}
          </span>
        )}
      </BaseNumberField.Group>
    </BaseNumberField.Root>
  );
}
