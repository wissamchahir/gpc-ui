import type { ResolvedMenu, ScreenModel } from "../resolve/model.ts";
import { findOption } from "../options/catalog.ts";

export const readScreenOption = (screen: ScreenModel, part: string, property: string) =>
  screen.look.get(findOption(part, property))!;

export const listScreensOfKind = (menu: ResolvedMenu, kind: string) =>
  menu.screens.filter((screen) => screen.kind === kind);

export const isTabbedScreen = (screen: ScreenModel) => screen.tab >= 0;
