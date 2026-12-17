import { Input } from "@base-ui/react/input";
import type { Overflow } from "gpc-ui/generator/menu/problem.ts";
import { useId } from "react";
import { joinClassNames } from "../class-names.ts";
import { joinIdentifiers } from "../join-identifiers.ts";
import { TextCount } from "../text-count/text-count.tsx";
import "../box/box.css";

type TextFieldProperties = {
  value: string;
  placeholder: string;
  isMono?: boolean;
  maximumLength?: number;
  label?: string | undefined;
  overflow?: Overflow | null;
  describedBy?: string | undefined;
  onChange: (value: string) => void;
};

export function TextField({
  value,
  placeholder,
  isMono = false,
  maximumLength,
  label,
  overflow = null,
  describedBy,
  onChange,
}: TextFieldProperties) {
  const countIdentifier = useId();
  const isOver = overflow !== null;
  return (
    <div className="box" data-invalid={isOver ? "" : undefined}>
      <Input
        className={joinClassNames("box__input", isMono ? "box__input--mono" : undefined)}
        value={value}
        placeholder={placeholder}
        maxLength={maximumLength}
        aria-label={label}
        aria-invalid={isOver || undefined}
        aria-describedby={joinIdentifiers(isOver ? countIdentifier : undefined, describedBy)}
        spellCheck={false}
        autoComplete="off"
        data-1p-ignore=""
        onValueChange={onChange}
      />
      {isOver && (
        <TextCount identifier={countIdentifier} overflow={overflow} className="box__count" />
      )}
    </div>
  );
}
