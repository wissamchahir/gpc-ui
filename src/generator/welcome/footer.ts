import type { ResolvedMenu } from "../resolve/model.ts";
import { expandGlyphs } from "../menu/measure/glyphs.ts";

const DEFAULT_WELCOME_FOOTER = "PRESS {cross} TO START";

export const readWelcomeFooter = (menu: ResolvedMenu) =>
  menu.model.welcome?.footer ?? expandGlyphs(DEFAULT_WELCOME_FOOTER, menu.model.controller);
