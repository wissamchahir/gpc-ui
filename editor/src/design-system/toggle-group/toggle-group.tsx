import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup as BaseToggleGroup } from "@base-ui/react/toggle-group";
import type { Option } from "../option.ts";
import "./toggle-group.css";

type Width = "fill" | "fit";

type ToggleGroupProperties<Value extends string> = {
  label: string;
  value: Value | null;
  options: readonly Option<Value>[];
  width: Width;
  onChange: (value: Value) => void;
};

export function ToggleGroup<Value extends string>({
  label,
  value,
  options,
  width,
  onChange,
}: ToggleGroupProperties<Value>) {
  return (
    <BaseToggleGroup
      aria-label={label}
      className="toggle-group"
      value={value === null ? [] : [value]}
      onValueChange={(next) => {
        const [chosen] = next;
        if (chosen !== undefined) onChange(chosen);
      }}
    >
      {options.map((option) => (
        <Toggle
          key={option.value}
          value={option.value}
          className={`toggle-group__toggle toggle-group__toggle--${width}`}
        >
          {option.label}
        </Toggle>
      ))}
    </BaseToggleGroup>
  );
}
