import type { Overflow } from "gpc-ui/generator/menu/problem.ts";
import { useEffect, useId, type RefObject } from "react";
import type { FocusRequest } from "../app/focus-request.ts";
import { Input } from "../design-system/input/input.tsx";
import { joinIdentifiers } from "../design-system/join-identifiers.ts";
import { TextCount } from "../design-system/text-count/text-count.tsx";
import type { Path } from "../document/path.ts";
import type { Editor } from "../document/use-editor.ts";
import "./name-field.css";

type NameFieldProperties = {
  editor: Editor;
  path: Path;
  nameKey: string;
  value: string;
  placeholder: string;
  isAdded: boolean;
  overflow: Overflow | null;
  describedBy: string | undefined;
  reference: RefObject<HTMLInputElement | null>;
  focusedOption: FocusRequest<string> | null;
};

export function NameField({
  editor,
  path,
  nameKey,
  value,
  placeholder,
  isAdded,
  overflow,
  describedBy,
  reference,
  focusedOption,
}: NameFieldProperties) {
  const countIdentifier = useId();
  const isOver = overflow !== null;
  const isFocusRequested = focusedOption?.isFlashing === true && focusedOption.target === nameKey;
  const focusTimestamp = isFocusRequested ? focusedOption.timestamp : null;
  useEffect(() => {
    if (focusTimestamp !== null) reference.current?.focus();
  }, [focusTimestamp, reference]);
  return (
    <div className="name-field" data-invalid={isOver ? "" : undefined}>
      <Input
        ref={reference}
        appearance="name"
        aria-label="Name"
        aria-invalid={isOver || undefined}
        aria-describedby={joinIdentifiers(isOver ? countIdentifier : undefined, describedBy)}
        value={value}
        placeholder={placeholder}
        autoFocus={isAdded}
        onFocus={isAdded ? (event) => event.currentTarget.select() : undefined}
        onValueChange={(name) =>
          editor.dispatch({ kind: "rename", path, name, timestamp: Date.now() })
        }
      />
      {isOver && <TextCount identifier={countIdentifier} overflow={overflow} />}
    </div>
  );
}
