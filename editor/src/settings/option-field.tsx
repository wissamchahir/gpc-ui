import type { Property } from "../catalog/property.ts";
import { Field } from "../design-system/field/field.tsx";
import { Input } from "../design-system/input/input.tsx";
import { Select } from "../design-system/select/select.tsx";
import { Slider } from "../design-system/slider/slider.tsx";
import { Switch } from "../design-system/switch/switch.tsx";
import { ToggleGroup } from "../design-system/toggle-group/toggle-group.tsx";
import { isJsonList, type Json } from "../document/json.ts";
import { chooseControl, readShownValue, readStoredSwitch } from "./control.ts";
import { DEFAULT_PLACEHOLDER } from "./default-placeholder.ts";
import { formatKeyLabel } from "./label.ts";
import { ListField } from "./list-field.tsx";
import { NumberInput } from "./number-input.tsx";
import { StructureField } from "./structure-field.tsx";
import "./slider-field.css";

type OptionFieldProperties = {
  optionKey: string;
  property: Property;
  node: Json | undefined;
  onChange: (value: Json | undefined) => void;
};

const readText = (value: Json | undefined): string | null =>
  typeof value === "string" ? value : null;
const readNumber = (value: Json | undefined): number | null =>
  typeof value === "number" ? value : null;
const readEntries = (value: Json | undefined): readonly string[] =>
  isJsonList(value) ? value.filter((entry) => typeof entry === "string") : [];

export function OptionField({ optionKey, property, node, onChange }: OptionFieldProperties) {
  const label = formatKeyLabel(optionKey);
  const value = readShownValue(optionKey, property, node);
  const control = chooseControl(optionKey, property, node);
  switch (control.kind) {
    case "switch":
      return (
        <Field label={label} layout="inline" labelTarget="control" error={null}>
          <Switch
            isChecked={value === true}
            onChange={(isChecked) => onChange(readStoredSwitch(optionKey, property, isChecked))}
          />
        </Field>
      );
    case "toggles":
      return (
        <Field label={label} layout="row" labelTarget="group" error={null}>
          <ToggleGroup
            label={label}
            value={readText(value)}
            options={control.options}
            width="fill"
            onChange={onChange}
          />
        </Field>
      );
    case "select":
      return (
        <Field label={label} layout="row" labelTarget="group" error={null}>
          <Select
            label={label}
            value={readText(value)}
            options={control.options}
            placeholder={DEFAULT_PLACEHOLDER}
            onChange={(next) => onChange(next ?? undefined)}
          />
        </Field>
      );
    case "slider": {
      const number = readNumber(value);
      return (
        <Field label={label} layout="row" labelTarget="group" error={null}>
          <div className="slider-field">
            <Slider
              className="slider-field__slider"
              label={label}
              value={number ?? control.minimum}
              minimum={control.minimum}
              maximum={control.maximum}
              step={control.step}
              state={number === null ? "unset" : "set"}
              onChange={onChange}
            />
            <NumberInput label={label} value={number} bounds={control} onChange={onChange} />
          </div>
        </Field>
      );
    }
    case "number":
      return (
        <Field label={label} layout="row" labelTarget="group" error={null}>
          <NumberInput
            label={label}
            value={readNumber(value)}
            bounds={control}
            onChange={onChange}
          />
        </Field>
      );
    case "text":
      return (
        <Field label={label} layout="row" labelTarget="control" error={null}>
          <Input
            appearance="boxed"
            value={readText(value) ?? ""}
            onValueChange={(next) => onChange(next === "" ? undefined : next)}
          />
        </Field>
      );
    case "list":
      return (
        <Field label={label} layout="row" labelTarget="group" error={null}>
          <ListField label={label} entries={readEntries(value)} onChange={onChange} />
        </Field>
      );
    case "structure":
      return <StructureField label={label} value={value} onChange={onChange} />;
    default: {
      const unhandled: never = control;
      return unhandled;
    }
  }
}
