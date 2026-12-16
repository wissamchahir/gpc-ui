import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup as BaseToggleGroup } from "@base-ui/react/toggle-group";
import { Icon } from "../icon/icon.tsx";
import type { IconName } from "../icon/paths.ts";
import { Tooltip } from "../tooltip/tooltip.tsx";
import "../icon-button/icon-button.css";
import "./icon-toggle-group.css";

type IconOption<Value extends string> = {
  value: Value;
  label: string;
  icon: IconName;
  hint: string;
};

type IconToggleGroupProperties<Value extends string> = {
  label: string;
  value: Value;
  options: readonly IconOption<Value>[];
  onChange: (value: Value) => void;
};

export function IconToggleGroup<Value extends string>({
  label,
  value,
  options,
  onChange,
}: IconToggleGroupProperties<Value>) {
  return (
    <BaseToggleGroup
      aria-label={label}
      orientation="vertical"
      className="icon-toggle-group"
      value={[value]}
      onValueChange={(next) => {
        const [chosen] = next;
        if (chosen !== undefined) onChange(chosen);
      }}
    >
      {options.map((option) => (
        <Tooltip key={option.value} label={option.label} hint={option.hint} side="right">
          <Toggle
            value={option.value}
            aria-label={option.label}
            className="icon-button icon-button--square"
          >
            <Icon name={option.icon} />
          </Toggle>
        </Tooltip>
      ))}
    </BaseToggleGroup>
  );
}
