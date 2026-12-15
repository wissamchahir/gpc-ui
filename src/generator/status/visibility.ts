import type { ResolvedMenu } from "../resolve/model.ts";

export const isStatusOn = (menu: ResolvedMenu) => menu.file["status"] !== false;

export const isStatusShowingInput = (menu: ResolvedMenu) =>
  isStatusOn(menu) &&
  !menu.model.status?.show?.length &&
  !(typeof menu.model.status?.hint === "string" && menu.model.status.hint);
