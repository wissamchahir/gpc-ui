import type { LibraryPart } from "../library/part.ts";
import { encodeFlag } from "../declarations/encode-flag.ts";

export const statusPart: LibraryPart = {
  name: "status",
  file: "status/library",
  isUsed: ({ model }) => model.status !== null,
  buildHeader: ({ model }) => [
    "define HAS_STATUS = TRUE;",
    `define STATUS_SLEEP_MILLISECONDS = ${model.status?.sleepMilliseconds ?? 0};`,
    `define WAKE_ON_BUTTON = ${encodeFlag(model.status?.wakeOn === "button")};`,
  ],
  placeholders: [
    { kind: "define", name: "HAS_STATUS" },
    { kind: "function", name: "wake_status" },
    { kind: "function", name: "run_status" },
  ],
};
