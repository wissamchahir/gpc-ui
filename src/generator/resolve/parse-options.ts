import { parseMenuFile } from "../menu/parse.ts";
import { removeDrawing } from "./remove/drawing.ts";

function omitSave(value: object): Record<string, unknown> {
  const entries: [string, unknown][] = Object.entries(value);
  return Object.fromEntries(entries.filter(([key]) => key !== "save"));
}

export const parseOptions = (file: object) => parseMenuFile(omitSave(removeDrawing(file)));
