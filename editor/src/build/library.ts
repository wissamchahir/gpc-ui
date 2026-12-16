import { storeLibraryFiles } from "gpc-ui/generator/library/files.ts";

const LIBRARY_FOLDER = /^.*src\/generator\//;
const LIBRARY_EXTENSION = /\.gpc$/;

const files: Record<string, string> = import.meta.glob("../../../src/generator/**/*.gpc", {
  query: "?raw",
  import: "default",
  eager: true,
});

export function loadLibrary(): void {
  storeLibraryFiles(
    Object.fromEntries(
      Object.entries(files).map(([path, text]) => [
        path.replace(LIBRARY_FOLDER, "").replace(LIBRARY_EXTENSION, ""),
        text,
      ]),
    ),
  );
}
