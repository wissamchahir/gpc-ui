import { buildDrawingPartFilter } from "../library/filter.ts";
import { OPTIONS, SCREEN_TABLE_PREFIX, findOption, buildTableName } from "../options/catalog.ts";
import type { ResolvedMenu } from "../resolve/model.ts";
import { fillGapsWithShared } from "../declarations/fill/gaps.ts";
import { buildNumberArray } from "../declarations/arrays.ts";
import { KIND_NUMBER } from "../items/kinds.ts";

export function buildTableLines(menu: ResolvedMenu): string[] {
  const { screens, items } = menu;
  return OPTIONS.filter((candidate) => candidate.isTable).map((definition) => {
    const name = buildTableName(definition);
    if (name.startsWith(SCREEN_TABLE_PREFIX)) {
      const reads = buildDrawingPartFilter(definition.part, menu);
      return buildNumberArray(
        name,
        fillGapsWithShared(
          screens.map((screen) => (reads(screen) ? screen.look.get(definition) : null)),
        ),
      );
    }
    return buildNumberArray(
      name,
      definition === findOption("value", "radioMark")
        ? fillGapsWithShared(
            items.map((item) =>
              item.kind === KIND_NUMBER.OPTION ? item.look.get(definition) : null,
            ),
          )
        : items.map((item) => item.look.get(definition)),
    );
  });
}
