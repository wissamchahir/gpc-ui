import { DISPLAY } from "./display.ts";
import type { KindSpec } from "./kind-spec.ts";
import { NAVIGATION } from "./navigation.ts";
import { SCREENS } from "./screens.ts";
import { SETTINGS } from "./settings.ts";

export const SPECS: readonly KindSpec[] = [...SETTINGS, ...NAVIGATION, ...DISPLAY, ...SCREENS];
