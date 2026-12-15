import type { ResolvedMenu } from "../resolve/model.ts";

export const readMenuName = (menu: ResolvedMenu) => String(menu.file["name"] ?? "");
