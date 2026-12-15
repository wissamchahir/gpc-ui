import { chooseFrom, suggestChoice } from "../menu/schema/choose.ts";
import { requireFlag } from "../menu/schema/flag.ts";

const DIALOG_BUTTONS = ["both", "words", "glyphs"] as const;
const DEFAULT_DIALOG_BUTTONS = "both";

export const dialogShape = {
  confirmStart: chooseFrom(["yes", "no"]).optional(),
  dialog: chooseFrom(["box", "screen"]).optional(),
  dialogWrap: requireFlag().optional(),
  dialogButtons: suggestChoice(DIALOG_BUTTONS, "what the dialog's buttons show").default(
    DEFAULT_DIALOG_BUTTONS,
  ),
};
