import { Select as BaseSelect } from "@base-ui/react/select";
import { Glyph } from "../glyph/glyph.tsx";
import type { Option } from "../option.ts";
import "../popup/popup.css";
import "./select.css";

const POPUP_OFFSET = 4;

export type SelectOption<Value extends string> = Option<Value> & { readonly detail?: string };

type SelectProperties<Value extends string> = {
  label?: string;
  value: Value | null;
  options: readonly SelectOption<Value>[];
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
        <BaseSelect.Icon className="select__icon">
          <Glyph name="chevron" />
        </BaseSelect.Icon>
      </BaseSelect.Trigger>
      <BaseSelect.Portal>
        <BaseSelect.Positioner
          className="popup__positioner"
          side="bottom"
          align="start"
          sideOffset={POPUP_OFFSET}
          alignItemWithTrigger={false}
        >
          <BaseSelect.Popup className="popup select__popup">
            <BaseSelect.List>
              {options.map((option) => (
                <BaseSelect.Item
                  key={option.value}
                  value={option.value}
                  className="popup__item select__item"
                >
                  <BaseSelect.ItemText className="select__text">{option.label}</BaseSelect.ItemText>
                  {option.detail !== undefined && (
                    <span className="select__detail">{option.detail}</span>
                  )}
                  <BaseSelect.ItemIndicator className="select__check">
                    <Glyph name="check" />
                  </BaseSelect.ItemIndicator>
                </BaseSelect.Item>
              ))}
            </BaseSelect.List>
          </BaseSelect.Popup>
        </BaseSelect.Positioner>
      </BaseSelect.Portal>
    </BaseSelect.Root>
  );
}
