import { AddButton } from "../add-button/add-button.tsx";
import type { Reference } from "../reference-field/reference-field.tsx";
import { RemoveButton } from "../remove-button/remove-button.tsx";
import { Select } from "../select/select.tsx";
import "../box/box.css";
import "./reference-list-field.css";

type ReferenceListFieldProperties = {
  label: string;
  value: readonly string[];
  options: readonly Reference[];
  maximum: number;
  addLabel: string;
  onChange: (value: readonly string[]) => void;
};

export function ReferenceListField({
  label,
  value,
  options,
  maximum,
  addLabel,
  onChange,
}: ReferenceListFieldProperties) {
  const firstFree = options.find((option) => !value.includes(option.value));
  const optionsFor = (current: string) =>
    options.filter((option) => option.value === current || !value.includes(option.value));

  return (
    <div className="reference-list-field" role="group" aria-label={label}>
      {value.map((entry, index) => (
        <div key={entry} className="box reference-list-field__entry">
          <Select
            value={entry}
            options={optionsFor(entry)}
            placeholder="None"
            onChange={(next) =>
              onChange(next === null ? value.toSpliced(index, 1) : value.with(index, next))
            }
          />
          <RemoveButton
            label={`Remove ${options.find((option) => option.value === entry)?.label ?? entry}`}
            onClick={() => onChange(value.toSpliced(index, 1))}
          />
        </div>
      ))}
      {value.length < maximum && firstFree !== undefined && (
        <AddButton label={addLabel} onClick={() => onChange([...value, firstFree.value])} />
      )}
    </div>
  );
}
