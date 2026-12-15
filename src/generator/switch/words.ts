import type { ResolvedMenu } from "../resolve/model.ts";

export const listSwitchWords = (menu: ResolvedMenu) => [menu.model.words.on, menu.model.words.off];
