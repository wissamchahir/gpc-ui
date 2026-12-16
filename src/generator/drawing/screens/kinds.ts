import { SCREEN_KINDS } from "../../screens/kinds.ts";
import type { Problem } from "../../menu/problem.ts";
import type { Walked } from "../../resolve/walk-screens.ts";
import type { MenuModel } from "../state.ts";

const UNDRAWABLE_SCREEN_MESSAGE = "The Zen can't draw this kind of screen yet.";

export function findUndrawableScreens(model: MenuModel, walked: readonly Walked[]): Problem[] {
  return model.screens.flatMap((screen, index) => {
    const walkedScreen = walked[index];
    const isDrawable = SCREEN_KINDS.includes(screen.kind) || screen.kind === "panel";
    return isDrawable || walkedScreen === undefined
      ? []
      : [{ path: walkedScreen.path, message: UNDRAWABLE_SCREEN_MESSAGE }];
  });
}
