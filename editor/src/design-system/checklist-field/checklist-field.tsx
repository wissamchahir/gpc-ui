import { Checkbox } from "@base-ui/react/checkbox";
import { CheckboxGroup } from "@base-ui/react/checkbox-group";
import "./checklist-field.css";

type ChecklistFieldProperties = {
  options: readonly string[];
  value: readonly string[];
  emptyText: string;
  onChange: (value: readonly string[]) => void;
};

export function ChecklistField({ options, value, emptyText, onChange }: ChecklistFieldProperties) {
  if (options.length === 0) return <p className="checklist-field__empty">{emptyText}</p>;
  return (
    <CheckboxGroup
      className="checklist-field"
      value={value.filter((entry) => options.includes(entry))}
      onValueChange={onChange}
    >
      {options.map((option) => (
        <label key={option} className="checklist-field__option">
          <Checkbox.Root className="checklist-field__box" value={option}>
            <Checkbox.Indicator className="checklist-field__check">
              <svg className="checklist-field__tick" viewBox="0 0 16 16" aria-hidden="true">
                <path d="m3.5 8.5 3 3 6-7" fill="none" stroke="currentColor" strokeWidth="1.75" />
              </svg>
            </Checkbox.Indicator>
          </Checkbox.Root>
          {option}
        </label>
      ))}
    </CheckboxGroup>
  );
}
