import type { ResolvedMenu } from "../resolve/model.ts";
import { buildNumberArray } from "./arrays.ts";
import { FULL_ANCHORS } from "../menu/schema/full-look.ts";
import { findLookIndex } from "../lookup/look-index.ts";
import { listPerScreen } from "../screens/values.ts";

const DEFAULT_ANCHOR = "center";

export const buildLookAnchorArrays = (
  menu: ResolvedMenu,
  kind: "progress" | "spinner",
  looks: readonly string[],
  defaultLook: string,
) => {
  const name = kind.toUpperCase();
  return [
    buildNumberArray(
      `SCREENS_${name}_LOOK`,
      listPerScreen(menu, kind, (screen) =>
        findLookIndex(looks, screen.source?.["look"], defaultLook),
      ),
      "int8",
    ),
    buildNumberArray(
      `SCREENS_${name}_ANCHOR`,
      listPerScreen(menu, kind, (screen) =>
        findLookIndex(FULL_ANCHORS, screen.source?.["anchor"], DEFAULT_ANCHOR),
      ),
      "int8",
    ),
  ];
};
