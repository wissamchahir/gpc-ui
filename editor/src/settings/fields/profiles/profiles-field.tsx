import { Input } from "@base-ui/react/input";
import { NumberRow } from "../../../design-system/number-row/number-row.tsx";
import { Row } from "../../../design-system/row/row.tsx";
import { SwitchRow } from "../../../design-system/switch-row/switch-row.tsx";
import "../../../design-system/box/box.css";
import { AfterRow } from "./after-row.tsx";
import { EXAMPLE_NAMES } from "./example-names.ts";
import {
  DEFAULT_COUNT,
  MAXIMUM_COUNT,
  MINIMUM_COUNT,
  NAME_LENGTH,
  type Profiles,
} from "./profiles.ts";
import "./profiles-field.css";

type ProfilesFieldProperties = {
  value: Profiles;
  onChange: (value: Profiles) => void;
};

export function ProfilesField({ value, onChange }: ProfilesFieldProperties) {
  const count = value.count ?? DEFAULT_COUNT;
  const names = value.names ?? [];
  return (
    <div className="profiles-field">
      <NumberRow
        label="Profiles"
        description="How many profiles players can switch between."
        value={count}
        placeholder={String(DEFAULT_COUNT)}
        minimum={MINIMUM_COUNT}
        maximum={MAXIMUM_COUNT}
        onChange={(next) =>
          onChange({ ...value, count: next === null || next === DEFAULT_COUNT ? undefined : next })
        }
      />
      <Row
        label="Names"
        description={`Up to ${NAME_LENGTH} characters each, shown on the Zen screen.`}
        layout="wide"
        labelTarget="group"
      >
        <div className="profiles-field__names">
          {Array.from({ length: count }, (_, index) => (
            <div key={index} className="box">
              <span
                className="box__affix box__affix--start profiles-field__number"
                aria-hidden="true"
              >
                {index + 1}
              </span>
              <Input
                className="box__input"
                aria-label={`Profile ${index + 1} name`}
                maxLength={NAME_LENGTH}
                value={names[index] ?? ""}
                placeholder={EXAMPLE_NAMES[index % EXAMPLE_NAMES.length]}
                onValueChange={(name) =>
                  onChange({
                    ...value,
                    names: Array.from({ length: count }, (_, position) =>
                      position === index ? name : (names[position] ?? ""),
                    ),
                  })
                }
              />
            </div>
          ))}
        </div>
      </Row>
      <SwitchRow
        label="Can rename"
        description="Lets players rename a profile from the row menu."
        isChecked={value.rename === true}
        onChange={(rename) => onChange({ ...value, rename: rename || undefined })}
      />
      <SwitchRow
        label="Profile menu"
        description="Holding the extra button opens a menu to copy, rename or reset a profile."
        isChecked={value.popup === true}
        onChange={(popup) => onChange({ ...value, popup: popup || undefined })}
      />
      <AfterRow
        label="Switching"
        description="Where the menu goes after a player switches profile."
        value={value.after}
        onChange={(after) => onChange({ ...value, after })}
      />
      <AfterRow
        label="Copying"
        description="Where the menu goes after a player copies a profile."
        value={value.afterCopy}
        onChange={(afterCopy) => onChange({ ...value, afterCopy })}
      />
      {value.rename === true && (
        <AfterRow
          label="Renaming"
          description="Where the menu goes after a player renames a profile."
          value={value.afterRename}
          onChange={(afterRename) => onChange({ ...value, afterRename })}
        />
      )}
    </div>
  );
}
