import type { ResolvedMenu } from "../resolve/model.ts";
import { MESSAGE_NAMES, listMessages } from "../message/words.ts";
import {
  countToastValueCharacters,
  hasPoppingValues,
  hasSaveToast,
  measureToastCapacity,
} from "../toast/capacity.ts";
import { readUserCodeText } from "../generate/user-code.ts";
import { SCREEN_KINDS } from "../screens/kinds.ts";
import { buildByteArray } from "../declarations/arrays.ts";
import { LIBRARY_PARTS } from "./catalog.ts";
import { readLibraryFile } from "./files.ts";
import { LIBRARY_ANCHORS } from "./anchors.ts";
import { encodeFlag } from "../declarations/encode-flag.ts";
import { findActionNumber } from "../generate/actions.ts";
import { DEFAULT_SAVED_MILLISECONDS } from "../menu/limits.ts";
import { RESULT_ICONS } from "../menu/schema/full-look.ts";
import { THENS } from "../menu/schema/then.ts";
import { buildEnumDefines } from "../declarations/enum-defines.ts";
import { findIndexOrFirst } from "../lookup/index-or-first.ts";

const isDirtyingModuleUsed = (menu: ResolvedMenu) =>
  LIBRARY_PARTS.some(
    (part) => part.isUsed(menu) && LIBRARY_ANCHORS.dirtyingCode.test(readLibraryFile(part.file)),
  );

export function buildLibraryPartHeader(menu: ResolvedMenu): string {
  const messages = listMessages(menu);
  const hasValues = hasPoppingValues(menu);
  const codeText = readUserCodeText(menu.file.code);
  const hasToast = hasSaveToast(menu);
  const lines = MESSAGE_NAMES.map(
    (name) =>
      `define MESSAGE_${name.toUpperCase()} = ${findIndexOrFirst(messages, (message) => message === name)};`,
  );
  lines.push(`define MESSAGE_VALUE = ${encodeFlag(hasValues)};`);
  lines.push(
    `define MESSAGE_VALUE_CHARACTERS = ${hasValues ? Math.min(countToastValueCharacters(menu), measureToastCapacity(menu)) : 0};`,
  );
  lines.push(`define MESSAGE_TEXTS = ${encodeFlag(messages.length > 0)};`);
  const { saved, closeMilliseconds, shouldCloseAfterSaves } = menu.model;
  const savedFile = menu.file["saved"];
  const isSavedTimeFiled =
    typeof savedFile === "object" && savedFile !== null && "milliseconds" in savedFile;
  const isSavedTimeGiven = isSavedTimeFiled || saved.milliseconds !== DEFAULT_SAVED_MILLISECONDS;
  lines.push(`define CLOSE_MILLISECONDS = ${closeMilliseconds};`);
  lines.push(`define IDLE_SAVE = ${encodeFlag(shouldCloseAfterSaves)};`);
  lines.push(`define SAVED_HOME = ${encodeFlag(saved.then === "main")};`);
  lines.push(
    `define SHOULD_SHOW_SAVED_ON_PROFILE = ${encodeFlag(saved.isSavedOnProfile && hasToast)};`,
  );
  lines.push(`define SAVED_TIME = ${isSavedTimeGiven ? saved.milliseconds : 0};`);
  lines.push(`define SAVED_SCREEN = ${encodeFlag(saved.show === "screen" && hasToast)};`);
  lines.push(`define SAVED_TOAST = ${encodeFlag(hasToast)};`);
  lines.push(...buildEnumDefines("SCREEN", SCREEN_KINDS));
  lines.push(...buildEnumDefines("MESSAGE_ICON", RESULT_ICONS));
  lines.push(
    buildByteArray(
      "SCREENS_KIND",
      menu.screens.map((screen) => SCREEN_KINDS.indexOf(screen.kind)),
    ),
  );
  for (const part of LIBRARY_PARTS) if (part.isUsed(menu)) lines.push(...part.buildHeader(menu));
  const stayThen = THENS.indexOf("stay");
  const closeAction = findActionNumber("CLOSE");
  const shouldCloseAfterChange = menu.items.some(
    (item) => item.then !== stayThen || item.action === closeAction,
  );
  lines.push(
    `define CLOSE_LEAVES_DIRTY = ${encodeFlag(shouldCloseAfterChange || codeText !== "" || isDirtyingModuleUsed(menu))};`,
  );
  return lines.join("\n") + "\n";
}
