import { measureTextInk } from "../measure/layout.ts";
import { splitIntoTwoLines } from "./full-layout.ts";
import type { ParsedMenuFile } from "../menu/schema/file.ts";
import { FULL_LOOK_KEYS, readFullLook } from "../menu/screens/full-message.ts";
import { measureToastRoom } from "../menu/measure/geometry.ts";
import { DEFAULT_SAVED_MILLISECONDS } from "../menu/limits.ts";
import type { FullLook, Saved } from "../menu/model.ts";
import type { ReportProblem } from "../menu/reader.ts";
import { checkText } from "../menu/measure/text.ts";
import { mention } from "../menu/mention.ts";
import type { Path } from "../menu/problem.ts";
import type { ToastLook } from "../toast/schema.ts";
import type { SavedThen } from "./schema.ts";

const SAVED_KEY = "saved";
const DEFAULT_SAVED_TEXT = "Saved";
const DEFAULT_SAVED_SHOW = "toast";
const HIDDEN_IGNORED_KEYS = ["text", "milliseconds"] as const;

function readSavedThen(given: SavedThen | "home" | undefined): SavedThen {
  return given === "home" || given === "main" ? "main" : "close";
}

function checkSavedFits(
  saved: Saved,
  toast: ToastLook,
  toastFull: FullLook | null,
  textPath: Path,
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
      textPath,
      `"${saved.text}" is ${width} pixels wide, and only ${room} fit on one line. Shorten it.`,
    );
  else if (splitIntoTwoLines(saved.text, "small", room) === null)
    reportProblem(
      textPath,
      `"${saved.text}" is ${width} pixels wide, and only ${room} fit on a line. It doesn't fit in two lines either. Shorten it.`,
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
    reportProblem(
      [SAVED_KEY, "on"],
      `Nothing shows when ${mention("show")} is none, so a profile change shows nothing. Pick another thing to show, or take out profile.`,
    );
  const text = savedOptions.text ?? DEFAULT_SAVED_TEXT;
  const textPath = savedOptions.text === undefined ? [SAVED_KEY] : [SAVED_KEY, "text"];
  if (savedOptions.text !== undefined) checkText(text, textPath, reportProblem);
  const fullLookKeys = FULL_LOOK_KEYS.filter((key) => savedOptions[key] !== undefined);
  const full = show === "screen" ? readFullLook(savedOptions) : null;
  if (full === null)
    for (const key of fullLookKeys)
      reportProblem(
        [SAVED_KEY, key],
        `Only a saved message shown as a screen uses this. Take it out, or set ${mention("show")} to screen.`,
      );
  if (show === "none")
    for (const key of HIDDEN_IGNORED_KEYS.filter((key) => savedOptions[key] !== undefined))
      reportProblem(
        [SAVED_KEY, key],
        `Nothing shows when ${mention("show")} is none, so this does nothing. Take it out, or pick another thing to show.`,
      );
  const saved: Saved = {
    show,
    text,
    milliseconds: savedOptions.milliseconds ?? DEFAULT_SAVED_MILLISECONDS,
    then: readSavedThen(savedOptions.then),
    isSavedOnProfile,
    full,
  };
  checkSavedFits(saved, toast, toastFull, textPath, reportProblem);
  return saved;
}
