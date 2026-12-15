import type { ResolvedMenu } from "../resolve/model.ts";
import { isSettingItem } from "../items/kinds.ts";

export const findSettingIndex = (menu: ResolvedMenu, name: string): number | undefined => {
  const index = menu.items.findIndex(
    (candidate) =>
      isSettingItem(candidate) &&
      String(candidate.source["id"] ?? "").toLowerCase() === name.toLowerCase(),
  );
  return index < 0 ? undefined : index;
};
