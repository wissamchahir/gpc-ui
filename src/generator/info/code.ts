import type { ResolvedMenu } from "../resolve/model.ts";
import { KIND_NUMBER } from "../items/kinds.ts";

export function buildInfoReader(menu: ResolvedMenu): string {
  const reads = menu.items.flatMap((item, index) => {
    if (item.kind !== KIND_NUMBER.INFO) return [];
    const value =
      item.shape === KIND_NUMBER.INFO_SWITCH
        ? `(${item.variable} != 0)`
        : `clamp(${item.variable}, ${item.minimum}, ${item.maximum})`;
    return [`item == ${index} ? ${value} : `];
  });
  return `function get_info_value(item) {\n    return ${reads.join("")}0;\n}\n`;
}
