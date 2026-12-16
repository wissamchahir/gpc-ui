import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup as BaseToggleGroup } from "@base-ui/react/toggle-group";
import type { Option } from "../select/select.tsx";
import "./toggle-group.css";

type Width = "fill" | "fit";

type ToggleGroupProperties = {
  label: string;
  value: string | null;
  options: readonly Option[];
  width: Width;
  onChange: (value: string) => void;
};

export function ToggleGroup({ label, value, options, width, onChange }: ToggleGroupProperties) {
  return (
    <BaseToggleGroup
      aria-label={label}
      className="toggle-group"
      value={value === null ? [] : [value]}
      onValueChange={(next) => {
        const [chosen] = next;
        if (typeof chosen === "string") onChange(chosen);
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
