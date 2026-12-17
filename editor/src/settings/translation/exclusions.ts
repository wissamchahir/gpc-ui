import type { Exclusion } from "./exclusion.ts";
import { equal, filled, given, missing } from "./occupant.ts";

const mutual = (kindKey: string, first: string, second: string): Exclusion => ({
  kindKey,
  first: [filled(first)],
  second: [filled(second)],
  isFirstProtected: false,
});

export const EXCLUSIONS: readonly Exclusion[] = [
  mutual("action", "confirm", "hold"),
  mutual("picture", "full", "title"),
  mutual("gauge", "value", "default"),
  mutual("gauge", "value", "step"),
  mutual("gauge", "value", "wrap"),
  mutual("gauge", "value", "decimals"),
  {
    kindKey: "number",
    first: [filled("bar")],
    second: [equal("edit", "digits")],
    isFirstProtected: false,
  },
  {
    kindKey: "number",
    first: [filled("bar")],
    second: [filled("unit")],
    isFirstProtected: true,
  },
  {
    kindKey: "info",
    first: [filled("bar"), filled("onOff")],
    second: [filled("unit")],
    isFirstProtected: true,
  },
  {
    kindKey: "text",
    first: [equal("look", "result")],
    second: [filled("invert")],
    isFirstProtected: true,
  },
  {
    kindKey: "choice",
    first: [equal("look", "radio")],
    second: [filled("pick")],
    isFirstProtected: false,
  },
  {
    kindKey: "choice",
    first: [equal("look", "segments")],
    second: [equal("pick", "list")],
    isFirstProtected: false,
  },
  {
    kindKey: "status",
    first: [equal("sleepAfter", 0)],
    second: [filled("wakeOn")],
    isFirstProtected: true,
  },
  {
    kindKey: "script",
    first: [missing("closeAfter")],
    second: [given("closeAfterSaves")],
    isFirstProtected: true,
  },
];
