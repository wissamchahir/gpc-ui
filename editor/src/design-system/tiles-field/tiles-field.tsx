import { Toggle } from "@base-ui/react/toggle";
import { useState } from "react";
import { AddButton } from "../add-button/add-button.tsx";
import { ChoiceField } from "../choice-field/choice-field.tsx";
import { IdentifierField } from "../identifier-field/identifier-field.tsx";
import { ReferenceField, type Reference } from "../reference-field/reference-field.tsx";
import { RemoveButton } from "../remove-button/remove-button.tsx";
import { Row } from "../row/row.tsx";
import { TextField } from "../text-field/text-field.tsx";
import { UnitField } from "../unit-field/unit-field.tsx";
import { countRemainingColumns } from "./remaining-columns.ts";
import { describeSource, isSourceEmpty, readSource, type Source, type Tile } from "./tile.ts";
import "./tiles-field.css";

const MAXIMUM_TILES = 16;
const UNIT_SUGGESTIONS = ["%", "ms", "x", "°"];
const SOURCES: readonly { readonly value: Source; readonly label: string }[] = [
  { value: "variable", label: "Variable" },
  { value: "setting", label: "Setting" },
];

type TilesFieldProperties = {
  tiles: readonly Tile[];
  columns: number;
  settings: readonly Reference[];
  onChange: (tiles: readonly Tile[]) => void;
};

export function TilesField({ tiles, columns, settings, onChange }: TilesFieldProperties) {
  const [selected, setSelected] = useState<number | null>(tiles.length > 0 ? 0 : null);
  const tile = selected === null ? undefined : tiles[selected];
  const remainingColumns = countRemainingColumns(
    tiles.map((entry) => entry.span ?? 1),
    columns,
  );
  const widths = Array.from({ length: columns }, (_, index) => ({
    value: String(index + 1),
    label: String(index + 1),
  }));

  const update = (next: Tile) => {
    if (selected !== null) onChange(tiles.with(selected, next));
  };

  const remove = (index: number) => {
    onChange(tiles.toSpliced(index, 1));
    setSelected(tiles.length > 1 ? Math.max(0, index - 1) : null);
  };

  const add = () => {
    onChange([...tiles, {}]);
    setSelected(tiles.length);
  };

  return (
    <div className="tiles-field">
      <div
        className="tiles-field__grid"
        style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
      >
        {tiles.map((entry, index) => (
          <div
            key={index}
            className="tiles-field__slot"
            style={{ gridColumn: `span ${Math.min(entry.span ?? 1, columns)}` }}
          >
            <Toggle
              className="tiles-field__tile"
              pressed={selected === index}
              onPressedChange={() => setSelected(index)}
            >
              <span className="tiles-field__label" data-empty={entry.label ? undefined : ""}>
                {entry.label || `Tile ${index + 1}`}
              </span>
              <span
                className="tiles-field__source"
                data-empty={isSourceEmpty(entry) ? "" : undefined}
              >
                {describeSource(entry, settings)}
              </span>
            </Toggle>
            {selected === index && (
              <RemoveButton
                label={`Remove ${entry.label || `tile ${index + 1}`}`}
                className="tiles-field__remove"
                onClick={() => remove(index)}
              />
            )}
          </div>
        ))}
        <div className="tiles-field__add" style={{ gridColumn: `span ${remainingColumns}` }}>
          <AddButton label="Add tile" isDisabled={tiles.length >= MAXIMUM_TILES} onClick={add} />
        </div>
      </div>
      {tile !== undefined && (
        <div className="tiles-field__editor">
          <Row label="Label" description="Shown above the value on the tile.">
            <TextField
              value={tile.label ?? ""}
              placeholder="Kills"
              onChange={(label) => update({ ...tile, label: label || undefined })}
            />
          </Row>
          <Row
            label="Shows"
            description="Whether the tile reads a script variable or a menu setting."
            labelTarget="group"
          >
            <ChoiceField
              label="Shows"
              value={readSource(tile)}
              options={SOURCES}
              onChange={(next) =>
                update(
                  next === "setting"
                    ? { ...tile, value: undefined, setting: settings[0]?.value }
                    : { ...tile, setting: undefined, value: "" },
                )
              }
            />
          </Row>
          {readSource(tile) === "variable" ? (
            <Row label="Variable" description="The script variable whose value the tile shows.">
              <IdentifierField
                value={tile.value ?? ""}
                placeholder="kill_count"
                onChange={(value) => update({ ...tile, value })}
              />
            </Row>
          ) : (
            <Row
              label="Setting"
              description="The menu setting whose value the tile shows."
              labelTarget="select"
            >
              <ReferenceField
                value={tile.setting ?? null}
                options={settings}
                placeholder="Choose a setting"
                onChange={(setting) => update({ ...tile, setting: setting ?? undefined })}
              />
            </Row>
          )}
          <Row label="Unit" description="Written after the value, up to 3 characters.">
            <UnitField
              value={tile.unit ?? ""}
              suggestions={UNIT_SUGGESTIONS}
              onChange={(unit) => update({ ...tile, unit: unit || undefined })}
            />
          </Row>
          {columns > 1 && (
            <Row label="Width" description="How many columns the tile spans." labelTarget="group">
              <ChoiceField
                label="Width in columns"
                value={String(Math.min(tile.span ?? 1, columns))}
                options={widths}
                isMono
                onChange={(span) =>
                  update({ ...tile, span: Number(span) === 1 ? undefined : Number(span) })
                }
              />
            </Row>
          )}
        </div>
      )}
    </div>
  );
}
