import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import { joinClassNames } from "../class-names.ts";
import type { Option } from "../option.ts";
import "./choice-field.css";

type ChoiceFieldProperties<Value extends string> = {
  label: string;
  value: Value;
  options: readonly Option<Value>[];
  isMono?: boolean;
  onChange: (value: Value) => void;
};

export function ChoiceField<Value extends string>({
  label,
  value,
  options,
  isMono = false,
  onChange,
}: ChoiceFieldProperties<Value>) {
  return (
    <ToggleGroup
      className="choice-field"
      aria-label={label}
      value={[value]}
      onValueChange={(next) => {
        const picked = options.find((option) => option.value === next[0]);
        if (picked !== undefined) onChange(picked.value);
      }}
    >
      {options.map((option) => (
        <Toggle
          key={option.value}
          value={option.value}
          className={joinClassNames(
            "choice-field__option",
            isMono ? "choice-field__option--mono" : undefined,
          )}
        >
          {option.label}
        </Toggle>
      ))}
    </ToggleGroup>
  );
}
