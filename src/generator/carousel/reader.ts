import { checkLayout } from "../menu/validation/layout.ts";
import type { ScreenOptions } from "../menu/schema/screen/options.ts";
import type { Reader } from "../menu/reader.ts";

export function readCarousel(
  reader: Reader,
  given: Pick<ScreenOptions, "carousel" | "selector" | "paged" | "grid">,
  where: string,
): boolean {
  if (given.carousel !== true) return false;
  checkLayout(given, "carousel", ["grid", "paged", "selector"], where, reader.reportProblem);
  return true;
}
