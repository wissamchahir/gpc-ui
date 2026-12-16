import { Field } from "@base-ui/react/field";
import { joinClassNames } from "../class-names.ts";
import "./paragraph-field.css";

type Appearance = "plain" | "steps";

type ParagraphFieldProperties = {
  value: string;
  placeholder: string;
  rows?: number;
  label?: string;
  appearance?: Appearance;
  onChange: (value: string) => void;
};

const DEFAULT_ROWS = 3;

export function ParagraphField({
  value,
  placeholder,
  rows = DEFAULT_ROWS,
  label,
  appearance = "plain",
  onChange,
}: ParagraphFieldProperties) {
  return (
    <Field.Control
      className={joinClassNames("paragraph-field", `paragraph-field--${appearance}`)}
      value={value}
      placeholder={placeholder}
      aria-label={label}
      onValueChange={onChange}
      render={<textarea rows={rows} />}
    />
  );
}
