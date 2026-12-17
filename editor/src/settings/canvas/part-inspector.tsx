import type { Entry } from "../../canvas/selection.ts";
import { ChoiceField } from "../../design-system/choice-field/choice-field.tsx";
import { NumberRow } from "../../design-system/number-row/number-row.tsx";
import { Row } from "../../design-system/row/row.tsx";
import { Section } from "../../design-system/section/section.tsx";
import { SwitchRow } from "../../design-system/switch-row/switch-row.tsx";
import { TextField } from "../../design-system/text-field/text-field.tsx";
import { readMenuController } from "../../document/menu-controller.ts";
import type { OptionChanges } from "../../document/set-options.ts";
import type { Editor } from "../../document/use-editor.ts";
import { PictureField } from "./picture/picture-field.tsx";
import { TEXT_SIZES } from "../spec/choices.ts";
import { LevelFields } from "./level-fields.tsx";
import { Notes } from "./notes.tsx";
import { ValueFields } from "./value-fields.tsx";

type InspectorProperties = { editor: Editor; entry: Entry };

const LABELS = {
  x: "X",
  y: "Y",
  toX: "To X",
  toY: "To Y",
  width: "Width",
  height: "Height",
  radius: "Radius",
};

export function PartInspector({ editor, entry }: InspectorProperties) {
  const { given: part, notes, path } = entry;
  if (!part)
    return (
      <Section title="Part" isOptional={false}>
        <Notes notes={notes} />
      </Section>
    );
  const change = (changes: OptionChanges) =>
    editor.dispatch({ kind: "set-options", path, changes, timestamp: Date.now() });
  const number = (field: keyof typeof LABELS, value: number) => (
    <>
      <NumberRow
        label={LABELS[field]}
        value={value}
        placeholder={String(value)}
        onChange={(next) => {
          if (next !== null) change({ [field]: next });
        }}
      />
      <Notes notes={notes} field={field} />
    </>
  );
  return (
    <div className="inspector">
      <Section title={part.kind === "circle" ? "Center" : "Position"} isOptional={false}>
        {number("x", part.x)}
        {number("y", part.y)}
        {part.kind === "line" && (
          <>
            {number("toX", part.toX)}
            {number("toY", part.toY)}
          </>
        )}
      </Section>
      {part.kind !== "line" && (
        <Section title="Appearance" isOptional={false}>
          {part.kind === "text" && (
            <>
              <Row label="Text" layout="wide">
                <TextField
                  value={part.text}
                  placeholder="Enter text"
                  onChange={(text) => change({ text })}
                />
              </Row>
              <Notes notes={notes} field="text" />
            </>
          )}
          {part.kind === "value" && (
            <ValueFields part={part} file={editor.file} notes={notes} onChange={change} />
          )}
          {part.kind === "level" && (
            <LevelFields
              part={part}
              controller={readMenuController(editor.file)}
              onChange={change}
            />
          )}
          {"font" in part && (
            <>
              <Row label="Font" labelTarget="group" layout="wide">
                <ChoiceField
                  label="Font"
                  value={part.font}
                  options={TEXT_SIZES}
                  onChange={(font) => change({ font })}
                />
              </Row>
              <Notes notes={notes} field="font" />
              <SwitchRow
                label="Invert"
                isChecked={part.invert}
                onChange={(invert) => change({ invert })}
              />
            </>
          )}
          {"width" in part && (
            <>
              {number("width", part.width)}
              {number("height", part.height)}
            </>
          )}
          {part.kind === "circle" && number("radius", part.radius)}
          {"filled" in part && (
            <SwitchRow
              label="Filled"
              isChecked={part.filled}
              onChange={(filled) => change({ filled })}
            />
          )}
          {part.kind === "picture" && (
            <>
              <PictureField
                pixels={part.pixels}
                onChange={(pixels) => change({ pixels })}
                onImport={(pixels) =>
                  editor.dispatch({
                    kind: "set-option",
                    path,
                    key: "pixels",
                    value: pixels,
                    timestamp: Date.now(),
                  })
                }
              />
              <Notes notes={notes} field="pixels" />
            </>
          )}
        </Section>
      )}
    </div>
  );
}
