import { measureTextInk } from "../measure/layout.ts";
import { splitIntoTwoLines } from "./full-layout.ts";
import type { ParsedMenuFile } from "../menu/schema/file.ts";
import { FULL_LOOK_KEYS, readFullLook } from "../menu/screens/full-message.ts";
import { measureToastRoom } from "../menu/measure/geometry.ts";
import { DEFAULT_SAVED_MILLISECONDS } from "../menu/limits.ts";
import type { FullLook, Saved } from "../menu/model.ts";
import type { ReportProblem } from "../menu/reader.ts";
import { checkText } from "../menu/measure/text.ts";
import type { ToastLook } from "../toast/schema.ts";
import type { SavedThen } from "./schema.ts";

const DEFAULT_SAVED_TEXT = "Saved";
const DEFAULT_SAVED_SHOW = "toast";

function readSavedThen(given: SavedThen | "home" | undefined): SavedThen {
  return given === "home" || given === "main" ? "main" : "close";
}

function checkSavedFits(
  saved: Saved,
  toast: ToastLook,
  toastFull: FullLook | null,
  reportProblem: ReportProblem,
): void {
  if (saved.show === "none") return;
  const savedLook: ToastLook = saved.show === "screen" ? "full" : toast;
  const hasFrame = saved.full === null ? (toastFull?.hasFrame ?? false) : saved.full.hasFrame;
  const room = measureToastRoom(savedLook, hasFrame);
  const width = measureTextInk(saved.text, "small").width;
  if (width <= room) return;
  if (savedLook !== "full")
    reportProblem(
      "saved text",
      `"${saved.text}" is ${width} pixels wide in the small font; at most ${room} fit on one line of this message`,
    );
  else if (splitIntoTwoLines(saved.text, "small", room) === null)
    reportProblem(
      "saved text",
      `"${saved.text}" is ${width} pixels wide in the small font; at most ${room} fit on a line, and it doesn't fit in two lines`,
    );
}

export function readSaved(
  given: NonNullable<ParsedMenuFile["saved"]>,
  toast: ToastLook,
  toastFull: FullLook | null,
  reportProblem: ReportProblem,
): Saved {
  const savedOptions = typeof given === "string" ? { show: given } : given;
  const show = savedOptions.show ?? DEFAULT_SAVED_SHOW;
  const triggers = savedOptions.on === undefined ? [] : [savedOptions.on].flat();
  const isSavedOnProfile = triggers.includes("profile");
  if (show === "none" && isSavedOnProfile)
    reportProblem("saved on", '"show": "none" shows nothing, so "profile" would do nothing');
  const text = savedOptions.text ?? DEFAULT_SAVED_TEXT;
  if (savedOptions.text !== undefined) checkText(text, "saved text", reportProblem);
  const fullLookKeys = FULL_LOOK_KEYS.filter((key) => savedOptions[key] !== undefined);
  const full = show === "screen" ? readFullLook(savedOptions) : null;
  if (full === null && fullLookKeys.length > 0)
    reportProblem(
      "saved",
      `"${fullLookKeys[0]}" is for "show": "screen"; a "toast" one takes the menu's "toast" look`,
    );
  if (
    show === "none" &&
    (savedOptions.text !== undefined || savedOptions.milliseconds !== undefined)
  )
    reportProblem(
      "saved",
      '"show": "none" shows nothing, so "text" and "milliseconds" would do nothing',
    );
  const saved: Saved = {
    show,
    text,
    milliseconds: savedOptions.milliseconds ?? DEFAULT_SAVED_MILLISECONDS,
    then: readSavedThen(savedOptions.then),
    isSavedOnProfile,
    full,
  };
  checkSavedFits(saved, toast, toastFull, reportProblem);
  return saved;
}
