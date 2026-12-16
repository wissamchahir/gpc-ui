import { Field } from "@base-ui/react/field";
import { RowHead } from "../row/row-head.tsx";
import { Switch } from "../switch/switch.tsx";
import "../row/row.css";
import "./switch-row.css";

type SwitchRowProperties = {
  label: string;
  description?: string;
  isChecked: boolean;
  onChange: (isChecked: boolean) => void;
};

export function SwitchRow({ label, description, isChecked, onChange }: SwitchRowProperties) {
  return (
    <Field.Root className="switch-row">
      <RowHead label={label} description={description}>
        <Field.Label className="row__label switch-row__label" title={label}>
          {label}
        </Field.Label>
      </RowHead>
      <Switch isChecked={isChecked} onChange={onChange} />
    </Field.Root>
  );
}
