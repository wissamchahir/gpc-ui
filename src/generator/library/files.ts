const GENERATOR_FOLDER = new URL("../", import.meta.url);
const LIBRARY_EXTENSION = ".gpc";
const texts = new Map<string, string>();

export const storeLibraryFiles = (given: Readonly<Record<string, string>>) =>
  Object.entries(given).forEach(([file, text]) => texts.set(file, text));

export function readLibraryFile(file: string): string {
  const cached = texts.get(file);
  if (cached !== undefined) return cached;
  const text = process
    .getBuiltinModule("node:fs")
    .readFileSync(new URL(file + LIBRARY_EXTENSION, GENERATOR_FOLDER), "utf8");
  texts.set(file, text);
  return text;
}
