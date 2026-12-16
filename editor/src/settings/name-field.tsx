import { useEffect, type RefObject } from "react";
import type { FocusRequest } from "../app/focus-request.ts";
import { describe } from "../catalog/describe.ts";
import { Input } from "../design-system/input/input.tsx";
import { isJsonObject } from "../document/json.ts";
import { readAt, type Path } from "../document/path.ts";
import type { Editor } from "../document/use-editor.ts";

type NameFieldProperties = {
  editor: Editor;
  path: Path;
  placeholder: string;
  isAdded: boolean;
  reference: RefObject<HTMLInputElement | null>;
  focusedOption: FocusRequest<string> | null;
};

export function NameField({
  editor,
  path,
  placeholder,
  isAdded,
  reference,
  focusedOption,
}: NameFieldProperties) {
  const nameKey = describe(editor.file, path)?.nameKey ?? null;
  const isFocusRequested = focusedOption?.isFlashing === true && focusedOption.target === nameKey;
  const focusTimestamp = isFocusRequested ? focusedOption.timestamp : null;
  useEffect(() => {
    if (focusTimestamp !== null) reference.current?.focus();
  }, [focusTimestamp, reference]);
  if (nameKey === null) return null;
  const node = readAt(editor.file, path);
  const value = isJsonObject(node) ? node[nameKey] : undefined;
  return (
    <Input
      ref={reference}
      appearance="name"
      aria-label="Name"
      value={typeof value === "string" ? value : ""}
      placeholder={placeholder}
      autoFocus={isAdded}
      onFocus={isAdded ? (event) => event.currentTarget.select() : undefined}
      onValueChange={(name) =>
        editor.dispatch({ kind: "rename", path, name, timestamp: Date.now() })
      }
    />
  );
}
