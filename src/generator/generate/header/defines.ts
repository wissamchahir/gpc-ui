import type { ResolvedMenu } from "../../resolve/model.ts";
import { findItemSlot } from "../../items/slots.ts";
import { KIND_NUMBER } from "../../items/kinds.ts";

export function buildItemDefineLines({ items }: ResolvedMenu): string[] {
  return items.flatMap((item, index) => {
    const lines: string[] = [];
    if (item.name) lines.push(`define ${item.name} = ${findItemSlot(items, index)};`);
    if (item.kind === KIND_NUMBER.RANGE && item.name)
      lines.push(
        `define ${item.name.replace(/_LOW$/, "_HIGH")} = ${findItemSlot(items, index) + 1};`,
      );
    return lines;
  });
}
