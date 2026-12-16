import { joinClassNames } from "../class-names.ts";
import { ICON_PATHS, type IconName } from "./paths.ts";
import "./icon.css";

const VIEW_BOX = "0 -960 960 960";

export function Icon({ name, className }: { name: IconName; className?: string }) {
  return (
    <svg className={joinClassNames("icon", className)} viewBox={VIEW_BOX} aria-hidden="true">
      <path d={ICON_PATHS[name]} />
    </svg>
  );
}
