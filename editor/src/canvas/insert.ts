import type { Bounds } from "gpc-ui/generator/canvas/place.ts";
import { readPart } from "gpc-ui/generator/canvas/reader.ts";
import type { ScreenKey } from "../catalog/kinds.ts";
import type { Insertion } from "../document/insert.ts";
import { isJsonList } from "../document/json.ts";
import { updateMenuFile, type MenuFile } from "../document/menu-file.ts";
import { PARTS_KEY } from "../document/structure.ts";
import { SCREEN_HEIGHT, SCREEN_WIDTH } from "../screen/size.ts";
import { movePart } from "./move.ts";
import { readParts } from "./selection.ts";
import { TEMPLATES, type PartKind } from "./templates.ts";

const PART_GAP = 2;

function findSpace({ width, height }: Bounds, occupied: Bounds[]) {
  for (const gap of [PART_GAP, 0]) {
    for (let y = 0; y <= SCREEN_HEIGHT - height; y++) {
      for (let x = 0; x <= SCREEN_WIDTH - width; x++) {
        const overlap = occupied.find(
          (box) =>
            x < box.x + box.width + gap &&
            x + width + gap > box.x &&
            y < box.y + box.height + gap &&
            y + height + gap > box.y,
        );
        if (!overlap) return { x, y };
        x = overlap.x + overlap.width + gap - 1;
      }
    }
  }
  return { x: Math.floor((SCREEN_WIDTH - width) / 2), y: Math.floor((SCREEN_HEIGHT - height) / 2) };
}

export function insertPart(file: MenuFile, screen: ScreenKey, kind: PartKind): Insertion | null {
  const { entries, sources } = readParts(file, screen);
  const template = TEMPLATES[kind];
  const { placement } = readPart(template, sources);
  if (!placement) return null;
  const occupied = entries.flatMap((entry) => (entry.placement ? [entry.placement.bounds] : []));
  const position = findSpace(placement.bounds, occupied);
  const part = { ...template, ...movePart(placement, position) };
  const container = [screen, PARTS_KEY];
  const next = updateMenuFile(file, container, (parts) =>
    isJsonList(parts) ? [...parts, part] : [part],
  );
  return next === null ? null : { file: next, path: [...container, entries.length] };
}
