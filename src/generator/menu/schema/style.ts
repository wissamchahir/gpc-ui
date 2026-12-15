import type { z } from "zod";
import { TEXT_SIZES } from "../model.ts";
import { chooseFrom } from "./choose.ts";
import { requireFlag } from "./flag.ts";

export const styleShape = {
  text: chooseFrom(TEXT_SIZES).optional(),
  title: requireFlag().optional(),
  look: chooseFrom(["filled", "outline", "arrow", "label", "underline"]).optional(),
  editing: chooseFrom(["direct", "select"]).optional(),
  values: chooseFrom(["plain", "boxed"]).optional(),
  labels: chooseFrom(["fit", "clip", "scroll"]).optional(),
  scrollbar: chooseFrom(["bar", "thumb", "arrows", "none"]).optional(),
  hidden: chooseFrom(["remove", "placeholder", "strike", "dimmed"]).optional(),
  placeholder: chooseFrom(["arrow", "dots", "dash", "blank"]).optional(),
  dimmedLook: chooseFrom(["strike", "dither"]).optional(),
  listEnds: chooseFrom(["wrap", "stop"]).optional(),
  changedMark: chooseFrom(["dot", "none"]).optional(),
  headers: chooseFrom(["lines", "left", "plain"]).optional(),
  marker: chooseFrom(["arrow", "triangle", "dot"]).optional(),
  iconSpace: chooseFrom(["aligned", "own"]).optional(),
};

type StyleFile = z.infer<z.ZodObject<typeof styleShape>>;

export type ListStyle = { [Key in keyof StyleFile]-?: Exclude<StyleFile[Key], undefined> };
