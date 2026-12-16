import { Field } from "@base-ui/react/field";
import { NumberField as BaseNumberField } from "@base-ui/react/number-field";
import { getLargeStep } from "../number-field/large-step.ts";
import { RowHead } from "../row/row-head.tsx";
import "../box/box.css";
import "../number-field/number-field.css";
import "../row/row.css";
import "./number-row.css";

type NumberRowProperties = {
  label: string;
  description?: string;
  value: number | null;
  placeholder: string;
  suffix?: string | undefined;
  minimum?: number | undefined;
  maximum?: number | undefined;
  step?: number | undefined;
  onChange: (value: number | null) => void;
};

export function NumberRow({
  label,
  description,
  value,
  placeholder,
  suffix,
  minimum,
  maximum,
  step = 1,
  onChange,
}: NumberRowProperties) {
  return (
    <Field.Root className="row row--side">
      <BaseNumberField.Root
        className="number-row"
        value={value}
        min={minimum}
        max={maximum}
        step={step}
        largeStep={getLargeStep(step)}
        onValueChange={onChange}
      >
        <RowHead label={label} description={description}>
          <BaseNumberField.ScrubArea className="number-field__scrub">
            <Field.Label className="row__label" title={label}>
              {label}
            </Field.Label>
          </BaseNumberField.ScrubArea>
        </RowHead>
        <BaseNumberField.Group className="box">
          <BaseNumberField.Input
            className="box__input box__input--mono"
            placeholder={placeholder}
          />
          {suffix !== undefined && (
            <span className="box__affix" aria-hidden="true">
              {suffix}
            </span>
          )}
        </BaseNumberField.Group>
      </BaseNumberField.Root>
    </Field.Root>
  );
}
