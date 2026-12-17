import { ChecklistField } from "../../design-system/checklist-field/checklist-field.tsx";
import { ChoiceField } from "../../design-system/choice-field/choice-field.tsx";
import { DecimalsField } from "../../design-system/decimals-field/decimals-field.tsx";
import { IdentifierField } from "../../design-system/identifier-field/identifier-field.tsx";
import { ListField } from "../../design-system/list-field/list-field.tsx";
import { NumberRow } from "../../design-system/number-row/number-row.tsx";
import { ParagraphField } from "../../design-system/paragraph-field/paragraph-field.tsx";
import { PixelField } from "../../design-system/pixel-field/pixel-field.tsx";
import { PositionField } from "../../design-system/position-field/position-field.tsx";
import { RangeField } from "../../design-system/range-field/range-field.tsx";
import { ReferenceListField } from "../../design-system/reference-list-field/reference-list-field.tsx";
import { Row } from "../../design-system/row/row.tsx";
import { Select } from "../../design-system/select/select.tsx";
import { StepsField, type Page } from "../../design-system/steps-field/steps-field.tsx";
import { SwitchRow } from "../../design-system/switch-row/switch-row.tsx";
import { TableField } from "../../design-system/table-field/table-field.tsx";
import { TextField } from "../../design-system/text-field/text-field.tsx";
import { TilesField } from "../../design-system/tiles-field/tiles-field.tsx";
import type { Tile } from "../../design-system/tiles-field/tile.ts";
import { UnitField } from "../../design-system/unit-field/unit-field.tsx";
import { listSettingReferences } from "../../document/list-setting-references.ts";
import { readMenuController } from "../../document/menu-controller.ts";
import type { MenuFile } from "../../document/menu-file.ts";
import type { Path } from "../../document/path.ts";
import type { ButtonMap } from "../fields/button-map/button-map.ts";
import { ButtonMapField } from "../fields/button-map/button-map-field.tsx";
import { ControllerButtonField } from "../fields/controller-button/controller-button-field.tsx";
import { ProfilesField } from "../fields/profiles/profiles-field.tsx";
import type { Profiles } from "../fields/profiles/profiles.ts";
import { WordingField } from "../fields/wording/wording-field.tsx";
import type { Words } from "../fields/wording/words.ts";
import type { Overflow } from "gpc-ui/generator/menu/problem.ts";
import type { Field } from "../spec/field.ts";
import { MESSAGES } from "../spec/messages.ts";
import type { Values } from "../translation/values.ts";
import { listAvailableOptions } from "./available-options.ts";
import {
  readChoice,
  readNumber,
  readObjects,
  readRecord,
  readRows,
  readStrings,
  readText,
} from "./read-value.ts";
import { ScreenRow } from "./screen-row.tsx";

const SECONDS_SUFFIX = "s";
const MILLISECONDS_SUFFIX = "ms";
const SECONDS_STEP = 0.1;
const MILLISECONDS_STEP = 10;
const RANGE_PARTS = ["From", "To"] as const;
const DEFAULT_TILE_COLUMNS = 2;
const EMPTY_OPTIONS_TEXT = "Add options first.";

type RenderFieldProperties = {
  kindKey: string;
  field: Field;
  file: MenuFile;
  values: Values;
  overflow: Overflow | null;
  describedBy: string | undefined;
  onChange: (changes: Values) => void;
  onReference: (key: string, target: Path | null) => void;
};

export function RenderField({
  kindKey,
  field,
  file,
  values,
  overflow,
  describedBy,
  onChange,
  onReference,
}: RenderFieldProperties) {
  const value = values[field.key];
  const put = (next: unknown) => onChange({ [field.key]: next === "" ? undefined : next });
  const { label, description } = field;
  switch (field.control) {
    case "text":
      return (
        <Row label={label} description={description}>
          <TextField
            value={readText(value)}
            placeholder={field.placeholder}
            overflow={overflow}
            describedBy={describedBy}
            onChange={put}
          />
        </Row>
      );
    case "variable":
      return (
        <Row label={label} description={description}>
          <IdentifierField value={readText(value)} placeholder={field.placeholder} onChange={put} />
        </Row>
      );
    case "paragraph":
      return (
        <Row label={label} description={description} layout="wide">
          <ParagraphField value={readText(value)} placeholder={field.placeholder} onChange={put} />
        </Row>
      );
    case "number":
      return (
        <NumberRow
          label={label}
          description={description}
          value={readNumber(value)}
          placeholder={field.placeholder}
          suffix={field.suffix}
          minimum={field.minimum}
          maximum={field.maximum}
          step={field.step}
          onChange={put}
        />
      );
    case "duration": {
      const isSeconds = field.unit === "seconds";
      return (
        <NumberRow
          label={label}
          description={description}
          value={readNumber(value)}
          placeholder={field.placeholder}
          suffix={isSeconds ? SECONDS_SUFFIX : MILLISECONDS_SUFFIX}
          minimum={field.minimum}
          maximum={field.maximum}
          step={field.step ?? (isSeconds ? SECONDS_STEP : MILLISECONDS_STEP)}
          onChange={put}
        />
      );
    }
    case "range":
      return (
        <RangeField
          label={label}
          description={description}
          parts={RANGE_PARTS}
          value={[readNumber(values[field.minimumKey]), readNumber(values[field.maximumKey])]}
          placeholders={field.placeholders}
          onChange={([minimum, maximum]) =>
            onChange({
              [field.minimumKey]: minimum ?? undefined,
              [field.maximumKey]: maximum ?? undefined,
            })
          }
        />
      );
    case "pair": {
      const pair = Array.isArray(value) ? value : [];
      return (
        <RangeField
          label={label}
          description={description}
          parts={field.labels}
          value={[readNumber(pair[0]), readNumber(pair[1])]}
          placeholders={field.placeholders}
          isOrdered={false}
          onChange={([first, second]) =>
            put(first === null && second === null ? undefined : [first, second])
          }
        />
      );
    }
    case "unit":
      return (
        <Row label={label} description={description}>
          <UnitField value={readText(value)} suggestions={field.suggestions} onChange={put} />
        </Row>
      );
    case "decimals":
      return (
        <Row label={label} description={description} labelTarget="group">
          <DecimalsField label={label} value={readNumber(value)} onChange={put} />
        </Row>
      );
    case "segmented":
      return (
        <Row label={label} description={description} labelTarget="group">
          <ChoiceField
            label={label}
            value={readChoice(value) ?? field.fallback}
            options={listAvailableOptions(kindKey, field, file, values)}
            onChange={(next) => put(next === field.fallback ? undefined : next)}
          />
        </Row>
      );
    case "select":
      return (
        <Row label={label} description={description} labelTarget="select">
          <Select
            label={label}
            value={readChoice(value) ?? field.fallback}
            options={listAvailableOptions(kindKey, field, file, values)}
            placeholder={
              field.options.find((option) => option.value === field.fallback)?.label ?? ""
            }
            onChange={(next) => put(next === field.fallback ? undefined : next)}
          />
        </Row>
      );
    case "switch":
      return (
        <SwitchRow
          label={label}
          description={description}
          isChecked={value === true}
          onChange={put}
        />
      );
    case "list":
      return (
        <Row label={label} description={description} layout="wide" labelTarget="group">
          <ListField
            label={label}
            itemLabel={field.itemLabel}
            entries={readStrings(value)}
            placeholders={field.placeholders}
            addLabel={field.addLabel}
            onChange={(entries) => put(entries.length === 0 ? undefined : entries)}
          />
        </Row>
      );
    case "option": {
      const options = readStrings(values[field.listKey]).filter((entry) => entry !== "");
      if (options.length === 0) return null;
      return (
        <Row label={label} description={description} labelTarget="select">
          <Select
            label={label}
            value={readChoice(value)}
            options={options.map((entry) => ({ value: entry, label: entry }))}
            placeholder={options[0] ?? ""}
            onChange={put}
          />
        </Row>
      );
    }
    case "options": {
      const options = readStrings(values[field.listKey]).filter((entry) => entry !== "");
      if (options.length === 0) return null;
      return (
        <Row label={label} description={description} layout="wide" labelTarget="group">
          <ChecklistField
            options={options}
            value={readStrings(value)}
            emptyText={EMPTY_OPTIONS_TEXT}
            onChange={(next) => put(next.length === 0 ? undefined : next)}
          />
        </Row>
      );
    }
    case "settings": {
      const settings = listSettingReferences(file);
      const entries = readStrings(value);
      const isMissing = entries.some(
        (entry) => !settings.some((setting) => setting.value === entry),
      );
      return (
        <Row
          label={label}
          description={description}
          layout="wide"
          labelTarget="group"
          error={isMissing ? MESSAGES.missingSetting : null}
        >
          <ReferenceListField
            label={label}
            value={entries}
            options={settings}
            maximum={field.maximum}
            addLabel={field.addLabel}
            onChange={(next) => put(next.length === 0 ? undefined : next)}
          />
        </Row>
      );
    }
    case "pixels":
      return (
        <Row label={label} description={description} layout="wide" labelTarget="group">
          <PixelField
            label={label}
            width={field.width}
            height={field.height}
            rows={Array.isArray(value) ? readStrings(value) : null}
            onChange={(rows) => put(rows ?? undefined)}
          />
        </Row>
      );
    case "icon":
      return null;
    case "anchor":
      return (
        <Row label={label} description={description} labelTarget="group">
          <PositionField
            label={label}
            value={readChoice(value)}
            fallback={field.fallback}
            onChange={put}
          />
        </Row>
      );
    case "button":
      return (
        <Row label={label} description={description} labelTarget="group">
          <ControllerButtonField
            label={label}
            value={readChoice(value)}
            fallback={field.fallback}
            controller={readMenuController(file)}
            onChange={put}
          />
        </Row>
      );
    case "screen":
      return (
        <ScreenRow
          field={field}
          file={file}
          value={value}
          onChange={(target) => onReference(field.key, target)}
        />
      );
    case "table": {
      return (
        <Row label={label} description={description} layout="wide" labelTarget="group">
          <TableField
            columns={readStrings(value)}
            rows={readRows(values[field.rowsKey])}
            onChange={(next) =>
              onChange({
                [field.key]: next.columns,
                [field.rowsKey]: next.rows.length === 0 ? undefined : next.rows,
              })
            }
          />
        </Row>
      );
    }
    case "tiles":
      return (
        <Row label={label} description={description} layout="wide" labelTarget="group">
          <TilesField
            tiles={readObjects<Tile>(value)}
            columns={readNumber(values["columns"]) ?? DEFAULT_TILE_COLUMNS}
            settings={listSettingReferences(file)}
            onChange={(tiles) => put(tiles.length === 0 ? undefined : tiles)}
          />
        </Row>
      );
    case "pages":
      return (
        <Row label={label} description={description} layout="wide" labelTarget="group">
          <StepsField pages={readObjects<Page>(value)} onChange={put} />
        </Row>
      );
    case "wording":
      return (
        <WordingField
          words={readRecord<Words>(value)}
          onChange={(words) => put(Object.keys(words).length === 0 ? undefined : words)}
        />
      );
    case "buttonMap":
      return (
        <ButtonMapField
          value={readRecord<ButtonMap>(value)}
          controller={readMenuController(file)}
          onChange={(map) => put(Object.keys(map).length === 0 ? undefined : map)}
        />
      );
    case "profiles":
      return (
        <ProfilesField
          value={readRecord<Profiles>(value)}
          onChange={(profiles) => put(Object.keys(profiles).length === 0 ? undefined : profiles)}
        />
      );
    default: {
      const unhandled: never = field;
      return unhandled;
    }
  }
}
