import { Field as BaseField } from "@base-ui/react/field";
import type { ReactNode } from "react";
import "./field.css";

type Layout = "stacked" | "row" | "inline";
type LabelTarget = "control" | "group";

type FieldProperties = {
  label: string;
  layout: Layout;
  labelTarget: LabelTarget;
  error: string | null;
  children: ReactNode;
};

export function Field({ label, layout, labelTarget, error, children }: FieldProperties) {
  const isGroup = labelTarget === "group";
  return (
    <BaseField.Root className={`field field--${layout}`} invalid={error !== null}>
      <BaseField.Label
        className="field__label"
        nativeLabel={!isGroup}
        render={isGroup ? <div /> : undefined}
      >
        {label}
      </BaseField.Label>
      {children}
      {error !== null && (
        <BaseField.Error className="field__error" match>
          {error}
        </BaseField.Error>
      )}
    </BaseField.Root>
  );
}
