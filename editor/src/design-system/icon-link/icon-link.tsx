import { Icon } from "../icon/icon.tsx";
import type { IconName } from "../icon/paths.ts";
import { Tooltip } from "../tooltip/tooltip.tsx";
import "../icon-button/icon-button.css";

type IconLinkProperties = {
  label: string;
  icon: IconName;
  href: string;
  side: "top" | "right" | "bottom";
};

export function IconLink({ label, icon, href, side }: IconLinkProperties) {
  return (
    <Tooltip label={label} side={side}>
      <a
        href={href}
        target="_blank"
        rel="noreferrer"
        aria-label={label}
        className="icon-button icon-button--cell"
      >
        <Icon name={icon} />
      </a>
    </Tooltip>
  );
}
