import { readPart } from "gpc-ui/generator/canvas/reader.ts";
import { findScreenKind, type ScreenKey } from "../catalog/kinds.ts";
import { isJsonList } from "../document/json.ts";
import type { MenuFile } from "../document/menu-file.ts";
import { lastIndexOf, readAt, type Path } from "../document/path.ts";
import { PARTS_KEY } from "../document/structure.ts";
import { readSources } from "./sources.ts";

export function readParts(file: MenuFile, screen: ScreenKey) {
  const container = [screen, PARTS_KEY];
  const parts = readAt(file, container);
  const sources = readSources(file);
  const entries = isJsonList(parts)
    ? parts.map((value, index) => ({
        ...readPart(value, sources),
        path: [...container, index],
      }))
    : [];
  return { screen, entries, sources };
}

export function findCanvas(file: MenuFile, path: Path | null) {
  if (!path) return null;
  const screen = findScreenKind(path[0]);
  if (!screen) return null;
  const canvas = readParts(file, screen.key);
  const index = lastIndexOf(path);
  const selected = index === null ? null : (canvas.entries[index] ?? null);
  return { ...canvas, selected };
}

export type Canvas = NonNullable<ReturnType<typeof findCanvas>>;
export type Entry = NonNullable<Canvas["selected"]>;
