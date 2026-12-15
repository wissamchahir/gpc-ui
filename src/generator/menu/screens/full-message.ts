import type { FullLookFile } from "../schema/full-look.ts";
import { RESULT_ICONS } from "../schema/full-look.ts";
import type { FullLook } from "../model.ts";

export const FULL_LOOK_KEYS = ["anchor", "frame", "font", "icon"] as const;
const DEFAULT_FULL_ANCHOR = "center";
const DEFAULT_FULL_HAS_FRAME = false;
const DEFAULT_FULL_FONT = "large";

export function readFullLook(given: FullLookFile): FullLook {
  return {
    anchor: given.anchor ?? DEFAULT_FULL_ANCHOR,
    hasFrame: given.frame ?? DEFAULT_FULL_HAS_FRAME,
    font: given.font ?? DEFAULT_FULL_FONT,
    icon: given.icon === undefined ? -1 : RESULT_ICONS.indexOf(given.icon),
  };
}
