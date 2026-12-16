import type { OptionFocus } from "../app/option-focus.ts";
import { describe } from "../catalog/describe.ts";
import { listOptions } from "../catalog/options.ts";
import { formatPath, readAt, type Path } from "../document/path.ts";
import type { Editor } from "../document/use-editor.ts";
import { OptionField } from "./option-field.tsx";
import { OptionRow } from "./option-row.tsx";
import "./settings.css";

type OptionsProperties = {
  editor: Editor;
  path: Path;
  keys: readonly string[];
  focusedOption: OptionFocus | null;
};

export function Options({ editor, path, keys, focusedOption }: OptionsProperties) {
  const kind = describe(editor.file, path);
  if (kind === null) return null;
  const properties = new Map(listOptions(kind));
  const node = readAt(editor.file, path);
  const shownKeys = keys.flatMap((key) => {
    const property = properties.get(key);
    return property === undefined ? [] : [{ key, property }];
  });
  return (
    <div className="settings__options">
      {shownKeys.map(({ key, property }, index) => {
        return (
          <OptionRow
            key={`${formatPath(path)}:${key}`}
            isFocused={focusedOption?.isFlashing === true && focusedOption.key === key}
            position={index === 0 ? "first" : "rest"}
          >
            <OptionField
              optionKey={key}
              property={property}
              node={node}
              onChange={(value) =>
                editor.dispatch({ kind: "set-option", path, key, value, timestamp: Date.now() })
              }
            />
          </OptionRow>
        );
      })}
    </div>
  );
}
