import type { ReactNode, Ref } from "react";
import { joinClassNames } from "../class-names.ts";
import "./panel.css";

type PanelElement = "section" | "nav" | "aside" | "header";

type PanelProperties = {
  element: PanelElement;
  label: string;
  className?: string;
  ref?: Ref<HTMLElement>;
  children: ReactNode;
};

export function Panel({ element: Tag, label, className, ref, children }: PanelProperties) {
  return (
    <Tag ref={ref} className={joinClassNames("panel", className)} aria-label={label}>
      {children}
    </Tag>
  );
}

export function PanelHead({ title, children }: { title: ReactNode; children?: ReactNode }) {
  return (
    <div className="panel__head">
      <h2 className="panel__title">{title}</h2>
      {children}
    </div>
  );
}
