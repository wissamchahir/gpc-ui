import { Input } from "@base-ui/react/input";
import { Toggle } from "@base-ui/react/toggle";
import { AddButton } from "../add-button/add-button.tsx";
import { Glyph } from "../glyph/glyph.tsx";
import { RemoveButton } from "../remove-button/remove-button.tsx";
import { isVariableCell, readCell, writeCell, type Cell } from "./cell.ts";
import "./table-field.css";

const MINIMUM_COLUMNS = 2;
const MAXIMUM_COLUMNS = 4;
const MAXIMUM_ROWS = 64;
const EMPTY_COLUMNS = ["", ""];
const HEADER_EXAMPLES = ["Weapon", "Damage", "Range", "Rate"];
const NAME_EXAMPLE = "AK-47";
const NUMBER_EXAMPLE = "36";
const VARIABLE_EXAMPLE = "ammo_left";

export type Table = { columns: readonly string[]; rows: readonly (readonly Cell[])[] };

type TableFieldProperties = Table & { onChange: (next: Table) => void };

const readPlaceholder = (column: number, cell: Cell | undefined) => {
  if (column === 0) return NAME_EXAMPLE;
  return isVariableCell(cell) ? VARIABLE_EXAMPLE : NUMBER_EXAMPLE;
};

export function TableField({ columns, rows, onChange }: TableFieldProperties) {
  const shownColumns = columns.length >= MINIMUM_COLUMNS ? columns : EMPTY_COLUMNS;
  const canRemoveColumn = shownColumns.length > MINIMUM_COLUMNS;

  const setCell = (row: number, column: number, cell: Cell) =>
    onChange({
      columns: shownColumns,
      rows: rows.with(
        row,
        shownColumns.map((_, index) => (index === column ? cell : (rows[row]?.[index] ?? ""))),
      ),
    });

  const removeColumn = (column: number) =>
    onChange({
      columns: shownColumns.toSpliced(column, 1),
      rows: rows.map((row) => row.toSpliced(column, 1)),
    });

  return (
    <div className="table-field">
      <div
        className="table-field__grid"
        style={{ gridTemplateColumns: `repeat(${shownColumns.length}, minmax(0, 1fr))` }}
        role="table"
        aria-label="Table"
      >
        <div role="row" className="table-field__row">
          {shownColumns.map((title, column) => (
            <div
              key={column}
              role="columnheader"
              className="table-field__slot table-field__slot--head"
            >
              <Input
                className="table-field__cell"
                aria-label={`Column ${column + 1} title`}
                value={title}
                placeholder={HEADER_EXAMPLES[column]}
                onValueChange={(next) =>
                  onChange({ columns: shownColumns.with(column, next), rows })
                }
              />
              {canRemoveColumn && (
                <RemoveButton
                  label={`Remove ${title || `column ${column + 1}`}`}
                  className="table-field__remove"
                  onClick={() => removeColumn(column)}
                />
              )}
            </div>
          ))}
        </div>
        {rows.map((row, rowIndex) => (
          <div role="row" key={rowIndex} className="table-field__row">
            {shownColumns.map((title, column) => {
              const cell = row[column];
              const isVariable = isVariableCell(cell);
              const isLast = column === shownColumns.length - 1;
              return (
                <div
                  key={column}
                  role="cell"
                  className="table-field__slot"
                  data-variable={isVariable ? "" : undefined}
                  data-last={isLast ? "" : undefined}
                >
                  <Input
                    className="table-field__cell"
                    aria-label={`Row ${rowIndex + 1}, ${title || `column ${column + 1}`}`}
                    value={readCell(cell)}
                    placeholder={readPlaceholder(column, cell)}
                    onValueChange={(next) => setCell(rowIndex, column, writeCell(next, isVariable))}
                  />
                  <Toggle
                    className="table-field__kind"
                    pressed={isVariable}
                    aria-label="Read from a variable"
                    onPressedChange={(isPressed) =>
                      setCell(rowIndex, column, writeCell(readCell(cell), isPressed))
                    }
                  >
                    <Glyph name="variable" />
                  </Toggle>
                  {isLast && (
                    <RemoveButton
                      label={`Remove row ${rowIndex + 1}`}
                      className="table-field__remove-row"
                      onClick={() =>
                        onChange({ columns: shownColumns, rows: rows.toSpliced(rowIndex, 1) })
                      }
                    />
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>
      <div className="table-field__actions">
        <AddButton
          label="Add row"
          isDisabled={rows.length >= MAXIMUM_ROWS}
          onClick={() =>
            onChange({ columns: shownColumns, rows: [...rows, shownColumns.map(() => "")] })
          }
        />
        <AddButton
          label="Add column"
          isDisabled={shownColumns.length >= MAXIMUM_COLUMNS}
          onClick={() =>
            onChange({ columns: [...shownColumns, ""], rows: rows.map((row) => [...row, ""]) })
          }
        />
      </div>
    </div>
  );
}
