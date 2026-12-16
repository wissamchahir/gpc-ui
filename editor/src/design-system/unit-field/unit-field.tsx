import { Autocomplete } from "@base-ui/react/autocomplete";
import { useRef } from "react";
import { Glyph } from "../glyph/glyph.tsx";
import { UNIT_NAMES } from "./unit-names.ts";
import "../box/box.css";
import "../popup/popup.css";
import "./unit-field.css";

const MAXIMUM_UNIT_LENGTH = 3;
const POPUP_OFFSET = 4;

type UnitFieldProperties = {
  value: string;
  suggestions: readonly string[];
  label?: string;
  onChange: (value: string) => void;
};

export function UnitField({ value, suggestions, label, onChange }: UnitFieldProperties) {
  const group = useRef<HTMLDivElement>(null);
  const name = UNIT_NAMES[value];
  return (
    <Autocomplete.Root
      items={[...suggestions]}
      value={value}
      onValueChange={(next) => onChange(next.slice(0, MAXIMUM_UNIT_LENGTH))}
      openOnInputClick
      filter={null}
    >
      <Autocomplete.InputGroup ref={group} className="box">
        <Autocomplete.Input
          className="box__input box__input--mono"
          placeholder="None"
          maxLength={MAXIMUM_UNIT_LENGTH}
          aria-label={label}
        />
        {name !== undefined && <span className="box__affix">{name}</span>}
        <Autocomplete.Trigger className="box__icon-button" aria-label="Show common units">
          <Glyph name="chevron" />
        </Autocomplete.Trigger>
      </Autocomplete.InputGroup>
      <Autocomplete.Portal>
        <Autocomplete.Positioner
          className="popup__positioner"
          anchor={group}
          side="bottom"
          align="start"
          sideOffset={POPUP_OFFSET}
        >
          <Autocomplete.Popup className="popup unit-field__popup">
            <Autocomplete.List>
              {(unit: string) => (
                <Autocomplete.Item
                  key={unit}
                  value={unit}
                  className="popup__item unit-field__item"
                  data-chosen={unit === value ? "" : undefined}
                >
                  <span className="unit-field__symbol">{unit}</span>
                  <span className="unit-field__name">{UNIT_NAMES[unit] ?? ""}</span>
                  <span className="unit-field__check">
                    <Glyph name="check" />
                  </span>
                </Autocomplete.Item>
              )}
            </Autocomplete.List>
          </Autocomplete.Popup>
        </Autocomplete.Positioner>
      </Autocomplete.Portal>
    </Autocomplete.Root>
  );
}
