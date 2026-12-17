import type { ReactNode } from "react";
import { joinClassNames } from "../design-system/class-names.ts";
import "./panel-slot.css";

type PanelSlotProperties = {
  edge: "left" | "right" | "bottom";
  isHidden: boolean;
  className: string;
  children: ReactNode;
};

export function PanelSlot({ edge, isHidden, className, children }: PanelSlotProperties) {
  return (
    <div
      className={joinClassNames("panel-slot", `panel-slot--${edge}`, className)}
      inert={isHidden}
    >
      {children}
    </div>
  );
}
