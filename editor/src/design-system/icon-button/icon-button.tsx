import { Button as BaseButton } from "@base-ui/react/button";
import type { ComponentProps } from "react";
import { joinClassNames } from "../class-names.ts";
import { Icon } from "../icon/icon.tsx";
import type { IconName } from "../icon/paths.ts";
import { Tooltip } from "../tooltip/tooltip.tsx";
import "./icon-button.css";

type Shape = "square" | "edge";
type Side = "top" | "right" | "bottom";

type IconButtonProperties = Omit<ComponentProps<typeof BaseButton>, "className" | "children"> & {
  label: string;
  icon: IconName;
  shape: Shape;
  side: Side;
  tooltip?: string;
  hint?: string;
  className?: string;
};

export function IconButton({
  label,
  icon,
  shape,
  side,
  tooltip,
  hint,
  className,
  ...properties
}: IconButtonProperties) {
  return (
    <Tooltip label={tooltip ?? label} side={side} {...(hint === undefined ? {} : { hint })}>
      <BaseButton
        {...properties}
        aria-label={label}
        className={joinClassNames("icon-button", `icon-button--${shape}`, className)}
      >
        <Icon name={icon} />
      </BaseButton>
    </Tooltip>
  );
}
