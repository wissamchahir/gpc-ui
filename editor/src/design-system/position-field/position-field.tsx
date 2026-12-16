import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { POSITIONS } from "./positions.ts";
import "./position-field.css";

type PositionFieldProperties = {
  label: string;
  value: string | null;
  fallback: string;
  onChange: (value: string) => void;
};

export function PositionField({ label, value, fallback, onChange }: PositionFieldProperties) {
  const chosen = value ?? fallback;
  const name = POSITIONS.find((position) => position.value === chosen)?.label ?? "";
  return (
    <div className="position-field">
      <RadioGroup
        className="position-field__grid"
        aria-label={label}
        value={chosen}
        onValueChange={(next) => onChange(String(next))}
      >
        {POSITIONS.map((position) => (
          <Radio.Root
            key={position.value}
            value={position.value}
            aria-label={position.label}
            className="position-field__cell"
          >
            <span className="position-field__dot" />
          </Radio.Root>
        ))}
      </RadioGroup>
      <span className="position-field__name" aria-hidden="true">
        {name}
      </span>
    </div>
  );
}
