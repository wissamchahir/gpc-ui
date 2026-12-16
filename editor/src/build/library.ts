import { storeLibraryFiles } from "gpc-ui/generator/library/files.ts";

const FOLDER_SEPARATOR = "/";
const LIBRARY_EXTENSION = /\.gpc$/;

const files: Record<string, string> = import.meta.glob("../../../src/generator/**/*.gpc", {
  query: "?raw",
  import: "default",
  eager: true,
});

function findSharedFolder(paths: readonly string[]): string {
  const [first = "", ...rest] = paths;
  const shared = rest.reduce((prefix, path) => {
    let length = 0;
    while (length < prefix.length && prefix[length] === path[length]) length += 1;
    return prefix.slice(0, length);
  }, first);
  return shared.slice(0, shared.lastIndexOf(FOLDER_SEPARATOR) + 1);
}

export function loadLibrary(): void {
  const folder = findSharedFolder(Object.keys(files));
  storeLibraryFiles(
    Object.fromEntries(
      Object.entries(files).map(([path, text]) => [
        path.slice(folder.length).replace(LIBRARY_EXTENSION, ""),
        text,
      ]),
    ),
  );
}
