import { LEVEL_INPUTS, type Given } from "gpc-ui/generator/canvas/schema.ts";
import { BAR_SIZE, LETTERING } from "../../canvas/templates.ts";
import { ChoiceField } from "../../design-system/choice-field/choice-field.tsx";
import { Row } from "../../design-system/row/row.tsx";
import { Select } from "../../design-system/select/select.tsx";
import type { OptionChanges } from "../../document/set-options.ts";
import { nameButton } from "../fields/button-map/name-button.ts";
import type { Controller } from "../fields/controller-button/controller.ts";

const STICKS: Partial<Record<Level["input"], string>> = {
  LX: "Left stick X",
  LY: "Left stick Y",
  RX: "Right stick X",
  RY: "Right stick Y",
};
const DISPLAYS = [
  { value: "number", label: "Number" },
  { value: "bar", label: "Bar" },
] as const;

type Level = Extract<Given, { kind: "level" }>;
type LevelProperties = {
  part: Level;
  controller: Controller;
  onChange: (changes: OptionChanges) => void;
};

export function LevelFields({ part, controller, onChange }: LevelProperties) {
  const inputs = LEVEL_INPUTS.map((value) => ({
    value,
    label: STICKS[value] ?? nameButton(value, controller),
  }));
  const changeDisplay = (show: Level["show"]) => {
    if (show === part.show) return;
    onChange(
      show === "bar"
        ? { show, ...BAR_SIZE, font: undefined, invert: undefined }
        : { show, ...LETTERING, width: undefined, height: undefined },
    );
  };
  return (
    <>
      <Row label="Input" labelTarget="select">
        <Select
          value={part.input}
          options={inputs}
          placeholder="Choose an input"
          onChange={(input) => {
            if (input) onChange({ input });
          }}
        />
      </Row>
      <Row label="Show" labelTarget="group">
        <ChoiceField label="Show" value={part.show} options={DISPLAYS} onChange={changeDisplay} />
      </Row>
    </>
  );
}
