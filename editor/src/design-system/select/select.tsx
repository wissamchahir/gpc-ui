import { Select as BaseSelect } from "@base-ui/react/select";
import "../popup/popup.css";
import "./select.css";

export type Option = { readonly value: string; readonly label: string };

type SelectProperties = {
  label: string;
  value: string | null;
  options: readonly Option[];
  placeholder: string;
  onChange: (value: string | null) => void;
};

export function Select({ label, value, options, placeholder, onChange }: SelectProperties) {
  return (
    <BaseSelect.Root items={options} value={value} onValueChange={onChange}>
      <BaseSelect.Trigger className="select" aria-label={label}>
        <BaseSelect.Value className="select__value" placeholder={placeholder} />
      </BaseSelect.Trigger>
      <BaseSelect.Portal>
        <BaseSelect.Positioner
          className="popup__positioner"
          sideOffset={4}
          alignItemWithTrigger={false}
        >
          <BaseSelect.Popup className="popup">
            <BaseSelect.List>
              {options.map((option) => (
                <BaseSelect.Item key={option.value} value={option.value} className="popup__item">
                  <BaseSelect.ItemText>{option.label}</BaseSelect.ItemText>
                </BaseSelect.Item>
              ))}
            </BaseSelect.List>
          </BaseSelect.Popup>
        </BaseSelect.Positioner>
      </BaseSelect.Portal>
    </BaseSelect.Root>
  );
}
