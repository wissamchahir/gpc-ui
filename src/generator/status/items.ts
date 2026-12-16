import type { ResolvedMenu } from "../resolve/model.ts";
import { KIND_NUMBER } from "../items/kinds.ts";
import { MenuError } from "../menu/error.ts";

export function listStatusItems(menu: ResolvedMenu) {
  const names = (menu.file["status"] as { show?: string[] } | undefined)?.show;
  return (menu.model.status?.show ?? []).map((index, position) => {
    const setting = menu.model.settings[index];
    const name = names?.[position];
    const itemIndex =
      setting && !setting.isHidden
        ? menu.items.findIndex((item) => item.setting === setting)
        : menu.items.findIndex((item) => item.kind === KIND_NUMBER.INFO && item.variable === name);
    if (itemIndex < 0)
      throw new MenuError([
        {
          path: ["status", "show", position],
          message: `The status screen can't show "${name ?? setting?.label ?? index}" yet. Take it out.`,
        },
      ]);
    return itemIndex;
  });
}
