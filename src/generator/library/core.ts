import { readLibraryFile } from "./files.ts";

const CORE_FILES = [
  "library/state",
  "library/geometry",
  "library/frame",
  "library/print-values",
  "list/library",
  "save/library",
  "library/main",
] as const;

export const readMenuLibrary = () => CORE_FILES.map((file) => readLibraryFile(file)).join("\n");
