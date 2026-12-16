import { Tooltip as BaseTooltip } from "@base-ui/react/tooltip";
import type { ReactElement, ReactNode } from "react";
import "./tooltip.css";

const DELAY_MILLISECONDS = 400;
const POPUP_OFFSET = 6;

type Side = "top" | "right" | "bottom";

type TooltipProperties = {
  label: string;
  hint?: string;
  side?: Side;
  children: ReactElement;
};

export function TooltipProvider({ children }: { children: ReactNode }) {
  return <BaseTooltip.Provider delay={DELAY_MILLISECONDS}>{children}</BaseTooltip.Provider>;
}

export function Tooltip({ label, hint, side = "top", children }: TooltipProperties) {
  return (
    <BaseTooltip.Root>
      <BaseTooltip.Trigger render={children} />
      <BaseTooltip.Portal>
        <BaseTooltip.Positioner
          className="tooltip__positioner"
          side={side}
          sideOffset={POPUP_OFFSET}
        >
          <BaseTooltip.Popup className="tooltip">
            {label}
            {hint !== undefined && <kbd className="tooltip__hint">{hint}</kbd>}
          </BaseTooltip.Popup>
        </BaseTooltip.Positioner>
      </BaseTooltip.Portal>
    </BaseTooltip.Root>
  );
}
