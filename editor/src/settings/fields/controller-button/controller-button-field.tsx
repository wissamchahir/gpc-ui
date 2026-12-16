import { ChoiceField } from "../../../design-system/choice-field/choice-field.tsx";
import { BUTTONS } from "./buttons.ts";
import type { Controller } from "./controller.ts";

type ControllerButtonFieldProperties = {
  label: string;
  value: string | null;
  fallback: string;
  controller: Controller;
  onChange: (value: string) => void;
};

export function ControllerButtonField({
  label,
  value,
  fallback,
  controller,
  onChange,
}: ControllerButtonFieldProperties) {
  const options = BUTTONS.map((button) => ({ value: button.value, label: button[controller] }));
  return (
    <ChoiceField
      label={label}
      value={value ?? fallback}
      options={options}
      isMono
      onChange={onChange}
    />
  );
}
