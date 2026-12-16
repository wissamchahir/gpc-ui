import { Field } from "@base-ui/react/field";
import { Fieldset } from "@base-ui/react/fieldset";
import { useContext, type ReactNode } from "react";
import { joinClassNames } from "../class-names.ts";
import { IsLabelHidden } from "./is-label-hidden.ts";
import { RowHead } from "./row-head.tsx";
import "./row.css";

type Layout = "side" | "wide";
type LabelTarget = "control" | "select" | "group";

type RowProperties = {
  label: string;
  description?: string;
  layout?: Layout;
  labelTarget?: LabelTarget;
  error?: string | null;
  children: ReactNode;
};

export function Row({
  label,
  description,
  layout = "side",
  labelTarget = "control",
  error = null,
  children,
}: RowProperties) {
  const isLabelHidden = useContext(IsLabelHidden);
  const className = isLabelHidden ? "row row--wide row--label-hidden" : `row row--${layout}`;

  if (labelTarget === "group") {
    return (
      <Fieldset.Root className={joinClassNames(className, "row--group")}>
        <RowHead label={label} description={description}>
          <Fieldset.Legend className="row__label" title={label}>
            {label}
          </Fieldset.Legend>
        </RowHead>
        <div className="row__control">{children}</div>
        {error !== null && (
          <p className="row__error" role="alert">
            {error}
          </p>
        )}
      </Fieldset.Root>
    );
  }

  return (
    <Field.Root className={className} invalid={error !== null}>
      <RowHead label={label} description={description}>
        <Field.Label
          className="row__label"
          nativeLabel={labelTarget !== "select"}
          render={labelTarget === "select" ? <div /> : undefined}
          title={label}
        >
          {label}
        </Field.Label>
      </RowHead>
      <div className="row__control">{children}</div>
      {error !== null && (
        <Field.Error className="row__error" match>
          {error}
        </Field.Error>
      )}
    </Field.Root>
  );
}
