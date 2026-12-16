import { Field } from "@base-ui/react/field";
import { Fieldset } from "@base-ui/react/fieldset";
import { NumberField } from "../number-field/number-field.tsx";
import { RowHead } from "../row/row-head.tsx";
import { isReversed, type Pair } from "./is-reversed.ts";
import { messages } from "./messages.ts";
import "../row/row.css";
import "./range-field.css";

type RangeFieldProperties = {
  label: string;
  description?: string;
  parts: readonly [string, string];
  value: Pair;
  placeholders: readonly [string, string];
  isOrdered?: boolean;
  onChange: (value: Pair) => void;
};

export function RangeField({
  label,
  description,
  parts,
  value,
  placeholders,
  isOrdered = true,
  onChange,
}: RangeFieldProperties) {
  const [first, second] = value;
  const hasOrderError = isOrdered && isReversed(value);
  return (
    <Fieldset.Root className="row row--side range-field">
      <RowHead label={label} description={description}>
        <Fieldset.Legend className="row__label" title={label}>
          {label}
        </Fieldset.Legend>
      </RowHead>
      <div className="range-field__pair">
        <Field.Root className="range-field__part">
          <NumberField
            label={`${label}, ${parts[0].toLowerCase()}`}
            prefix={parts[0]}
            value={first}
            placeholder={placeholders[0]}
            onChange={(next) => onChange([next, second])}
          />
        </Field.Root>
        <Field.Root className="range-field__part" invalid={hasOrderError}>
          <NumberField
            label={`${label}, ${parts[1].toLowerCase()}`}
            prefix={parts[1]}
            value={second}
            placeholder={placeholders[1]}
            onChange={(next) => onChange([first, next])}
          />
        </Field.Root>
        {hasOrderError && first !== null && (
          <p className="row__error range-field__error" role="alert">
            {messages.rangeOrder(first)}
          </p>
        )}
      </div>
    </Fieldset.Root>
  );
}
