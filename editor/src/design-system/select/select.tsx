import { Select as BaseSelect } from "@base-ui/react/select";
import type { Option } from "../option.ts";
import "../popup/popup.css";
import "./select.css";

const POPUP_OFFSET = 4;

type SelectProperties<Value extends string> = {
  label: string;
  value: Value | null;
  options: readonly Option<Value>[];
  placeholder: string;
  onChange: (value: Value | null) => void;
};

export function Select<Value extends string>({
  label,
  value,
  options,
  placeholder,
  onChange,
}: SelectProperties<Value>) {
  return (
    <BaseSelect.Root items={options} value={value} onValueChange={onChange}>
      <BaseSelect.Trigger className="select" aria-label={label}>
        <BaseSelect.Value className="select__value" placeholder={placeholder} />
      </BaseSelect.Trigger>
      <BaseSelect.Portal>
        <BaseSelect.Positioner
          className="popup__positioner"
          sideOffset={POPUP_OFFSET}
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
