import type { LibraryPart } from "../library/part.ts";
import { listScreensOfKind } from "../screens/read.ts";
import { buildByteArray } from "../declarations/arrays.ts";
import { encodeFlag } from "../declarations/encode-flag.ts";
import { THENS } from "../menu/schema/then.ts";
import type { ResolvedMenu } from "../resolve/model.ts";

function readProfileAfter(menu: ResolvedMenu) {
  const { profiles } = menu.model;
  if (profiles === null) throw new TypeError("Cannot read properties of null (reading 'after')");
  return profiles.after;
}

export const profilesPart: LibraryPart = {
  name: "profiles",
  file: "profiles/library",
  screenKind: "profiles",
  isUsed: (menu) => listScreensOfKind(menu, "profiles").length > 0,
  buildHeader: (menu) => [
    `define PROFILE_LINK = ${encodeFlag(menu.model.screens.some((screen) => screen.kind === "profiles" && screen.argument > 0))};`,
    buildByteArray(
      "PROFILE_EDIT",
      menu.model.screens.map((screen) => (screen.kind === "profiles" ? screen.argument : 0)),
    ),
    `define PROFILE_AFTER = ${THENS.indexOf(readProfileAfter(menu))};`,
  ],
  placeholders: [
    { kind: "define", name: "PROFILE_LINK" },
    { kind: "array", name: "PROFILE_EDIT" },
    { kind: "variable", name: "profile_return_screen" },
    { kind: "function", name: "enter_profiles_screen" },
  ],
};
