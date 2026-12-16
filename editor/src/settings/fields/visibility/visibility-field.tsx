import {
  ReferenceField,
  type Reference,
} from "../../../design-system/reference-field/reference-field.tsx";
import { Row } from "../../../design-system/row/row.tsx";
import { Select } from "../../../design-system/select/select.tsx";
import { TextField } from "../../../design-system/text-field/text-field.tsx";
import { CONTROLLER_HINTS, EXAMPLE_SETTING_NAME } from "./hints.ts";
import { applyRule, readRule, RULES } from "./rule.ts";
import type { Visibility } from "./visibility.ts";
import "./visibility-field.css";

const DESCRIPTIONS = {
  rule: "Hides the row until the condition is met.",
  setting: "The setting this row waits for.",
  hint: "Shown greyed out in place of the row until it appears.",
} as const;

type VisibilityFieldProperties = {
  value: Visibility;
  settings: readonly Reference[];
  onChange: (value: Visibility) => void;
};

const buildHintPlaceholder = (value: Visibility, settings: readonly Reference[]): string => {
  switch (value.kind) {
    case "always":
      return "";
    case "controller":
      return CONTROLLER_HINTS[value.controller];
    case "setting": {
      const name =
        settings.find((setting) => setting.value === value.setting)?.label.toLowerCase() ??
        EXAMPLE_SETTING_NAME;
      return `Turn ${value.isOn ? "on" : "off"} ${name} first`;
    }
  }
};

export function VisibilityField({ value, settings, onChange }: VisibilityFieldProperties) {
  return (
    <div className="visibility-field">
      <Row label="Show" description={DESCRIPTIONS.rule} labelTarget="select">
        <Select
          value={readRule(value)}
          options={RULES}
          placeholder="Always"
          onChange={(rule) => onChange(applyRule(rule ?? "always", value))}
        />
      </Row>
      {value.kind === "setting" && (
        <Row label="Setting" description={DESCRIPTIONS.setting} labelTarget="select">
          <ReferenceField
            value={value.setting}
            options={settings}
            placeholder="Choose a setting"
            onChange={(setting) => onChange({ ...value, setting })}
          />
        </Row>
      )}
      {value.kind !== "always" && (
        <Row label="Hint" description={DESCRIPTIONS.hint}>
          <TextField
            value={value.hint}
            placeholder={buildHintPlaceholder(value, settings)}
            onChange={(hint) => onChange({ ...value, hint })}
          />
        </Row>
      )}
    </div>
  );
}
