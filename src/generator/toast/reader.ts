import type { ParsedMenuFile } from "../menu/schema/file.ts";
import { FULL_LOOK_KEYS, readFullLook } from "../menu/screens/full-message.ts";
import type { FullLook } from "../menu/model.ts";
import type { ReportProblem } from "../menu/reader.ts";
import type { ToastLook } from "./schema.ts";

const DEFAULT_TOAST = "bar";
const DEFAULT_TOAST_LOOK = "full";

export function readToast(
  options: ParsedMenuFile["toast"],
  reportProblem: ReportProblem,
): { toast: ToastLook; toastFull: FullLook | null } {
  const given = options ?? DEFAULT_TOAST;
  if (typeof given === "string")
    return { toast: given, toastFull: given === "full" ? readFullLook({}) : null };
  const toast = given.look ?? DEFAULT_TOAST_LOOK;
  if (toast !== "full" && FULL_LOOK_KEYS.some((key) => given[key] !== undefined))
    reportProblem("toast", '"anchor", "frame", "font" and "icon" are for the "full" look');
  return { toast, toastFull: toast === "full" ? readFullLook(given) : null };
}
