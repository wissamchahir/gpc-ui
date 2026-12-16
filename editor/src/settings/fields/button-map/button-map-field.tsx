import { Row } from "../../../design-system/row/row.tsx";
import { Select } from "../../../design-system/select/select.tsx";
import type { Controller } from "../controller-button/controller.ts";
import { assignButton } from "./assign-button.ts";
import type { ButtonMap } from "./button-map.ts";
import "./button-map-field.css";
import { BUTTONS, FACE_BUTTON_KEYS } from "./buttons.ts";
import { nameButton } from "./name-button.ts";
import { ROLES } from "./roles.ts";

type ButtonMapFieldProperties = {
  value: ButtonMap;
  controller: Controller;
  onChange: (value: ButtonMap) => void;
};

export function ButtonMapField({ value, controller, onChange }: ButtonMapFieldProperties) {
  return (
    <div className="button-map-field">
      {ROLES.map((role) => {
        const options = BUTTONS.filter(
          (button) => !role.isFaceOnly || FACE_BUTTON_KEYS.has(button.key),
        ).map((button) => ({ value: button.key, label: button[controller] }));
        return (
          <Row key={role.key} label={role.label} labelTarget="select">
            <Select
              value={value[role.key] ?? role.fallback}
              options={options}
              placeholder={nameButton(role.fallback, controller)}
              onChange={(button) =>
                onChange(assignButton(value, { role: role.key, fallback: role.fallback, button }))
              }
            />
          </Row>
        );
      })}
    </div>
  );
}
