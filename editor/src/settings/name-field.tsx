import type { RefObject } from "react";
import { describe } from "../catalog/describe.ts";
import { Field } from "../design-system/field/field.tsx";
import { Input } from "../design-system/input/input.tsx";
import { isJsonObject } from "../document/json.ts";
import { readAt, type Path } from "../document/path.ts";
import type { Editor } from "../document/use-editor.ts";

type NameFieldProperties = {
  editor: Editor;
  path: Path;
  isAdded: boolean;
  reference: RefObject<HTMLInputElement | null>;
};

export function NameField({ editor, path, isAdded, reference }: NameFieldProperties) {
  const nameKey = describe(editor.file, path)?.nameKey ?? null;
  if (nameKey === null) return null;
  const node = readAt(editor.file, path);
  const value = isJsonObject(node) ? node[nameKey] : undefined;
  return (
    <Field label="Name" layout="stacked" labelTarget="control" error={null}>
      <Input
        ref={reference}
        appearance="boxed"
        value={typeof value === "string" ? value : ""}
        autoFocus={isAdded}
        onFocus={isAdded ? (event) => event.currentTarget.select() : undefined}
        onValueChange={(name) =>
          editor.dispatch({ kind: "rename", path, name, timestamp: Date.now() })
        }
      />
    </Field>
  );
}
