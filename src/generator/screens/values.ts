import type { ResolvedMenu, ScreenModel } from "../resolve/model.ts";

export const listPerScreen = (
  menu: ResolvedMenu,
  kind: string,
  readValue: (screen: ScreenModel) => number,
) => menu.screens.map((screen) => (screen.kind === kind ? readValue(screen) : 0));
