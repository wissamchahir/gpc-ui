import { ScrollArea as BaseScrollArea } from "@base-ui/react/scroll-area";
import type { ReactNode } from "react";
import { joinClassNames } from "../class-names.ts";
import "./scroll-area.css";

type Direction = "vertical" | "both";

type ScrollAreaProperties = {
  direction: Direction;
  className?: string;
  children: ReactNode;
};

function Scrollbar({ orientation }: { orientation: "vertical" | "horizontal" }) {
  return (
    <BaseScrollArea.Scrollbar
      className="scroll-area__scrollbar"
      orientation={orientation}
      keepMounted
    >
      <BaseScrollArea.Thumb className="scroll-area__thumb" />
    </BaseScrollArea.Scrollbar>
  );
}

export function ScrollArea({ direction, className, children }: ScrollAreaProperties) {
  const canScrollSideways = direction === "both";
  return (
    <BaseScrollArea.Root className={joinClassNames("scroll-area", className)}>
      <BaseScrollArea.Viewport className="scroll-area__viewport">
        <BaseScrollArea.Content>{children}</BaseScrollArea.Content>
      </BaseScrollArea.Viewport>
      <Scrollbar orientation="vertical" />
      {canScrollSideways && <Scrollbar orientation="horizontal" />}
      {canScrollSideways && <BaseScrollArea.Corner />}
    </BaseScrollArea.Root>
  );
}
