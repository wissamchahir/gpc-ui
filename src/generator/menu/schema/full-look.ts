import type { z } from "zod";
import { suggestChoice } from "./choose.ts";
import { TEXT_SIZES } from "../model.ts";
import { chooseFrom } from "./choose.ts";
import { requireFlag } from "./flag.ts";

export const RESULT_ICONS = ["tick", "cross", "warning", "info"] as const;
export const FULL_ANCHORS = [
  "topLeft",
  "top",
  "topRight",
  "left",
  "center",
  "right",
  "bottomLeft",
  "bottom",
  "bottomRight",
] as const;
export type FullAnchor = (typeof FULL_ANCHORS)[number];

export const fullLookShape = {
  anchor: suggestChoice(FULL_ANCHORS).optional(),
  frame: requireFlag().optional(),
  font: chooseFrom(TEXT_SIZES).optional(),
  icon: chooseFrom(RESULT_ICONS).optional(),
};

export type FullLookFile = z.infer<z.ZodObject<typeof fullLookShape>>;
