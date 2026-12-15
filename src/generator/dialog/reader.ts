import type { ParsedMenuFile } from "../menu/schema/file.ts";

const DEFAULT_CONFIRM_START = "yes";
const DEFAULT_DIALOG = "box";
const DEFAULT_SHOULD_WRAP_DIALOG = false;

export function readDialog(file: Pick<ParsedMenuFile, "confirmStart" | "dialog" | "dialogWrap">) {
  return {
    confirmStart: file.confirmStart ?? DEFAULT_CONFIRM_START,
    dialog: file.dialog ?? DEFAULT_DIALOG,
    shouldWrapDialog: file.dialogWrap ?? DEFAULT_SHOULD_WRAP_DIALOG,
  };
}
