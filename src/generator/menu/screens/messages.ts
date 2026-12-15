import { readDialog } from "../../dialog/reader.ts";
import { readSaved } from "../../saved/reader.ts";
import { readToast } from "../../toast/reader.ts";
import type { ResolvedReader } from "../reader.ts";

const DEFAULT_HOLD_LOOK = "fill";

export function readMessages(reader: ResolvedReader) {
  const { file, reportProblem } = reader;
  const { toast, toastFull } = readToast(file.toast, reportProblem);
  return {
    ...readDialog(file),
    toast,
    toastFull,
    saved: readSaved(file.saved ?? {}, toast, toastFull, reportProblem),
    dialogButtons: file.dialogButtons,
    bar: file.bar,
    spinnerCorner: file.spinnerCorner,
    holdLook: file.holdLook ?? DEFAULT_HOLD_LOOK,
  };
}
