import type { MenuFile } from "../../generate/menu-file.ts";
import type { ItemModel, SaveModel } from "../../resolve/model.ts";
import type { MenuModel, ModelSetting } from "../state.ts";
import { placeSavedBits, buildSaveId } from "../../save/bits.ts";
import { findBlocksStart } from "../../save/blocks.ts";
import { KIND_NUMBER } from "../../items/kinds.ts";
import { HIGH_SUFFIX } from "../../declarations/range-suffixes.ts";

export function readSave(
  problems: string[],
  file: MenuFile,
  model: MenuModel,
  grouped: ItemModel[][],
): SaveModel | null {
  const profileCount = model.profiles?.count ?? 0;
  const configuration = file["save"] === false ? null : (file["save"] ?? {});
  const savedSettings = findSavedSettings(model);
  checkSave(problems, file, configuration, profileCount, savedSettings, grouped);
  if (!configuration || (savedSettings.length === 0 && profileCount === 0)) return null;
  return buildSave(problems, file, model, configuration, profileCount, savedSettings);
}

interface SaveConfiguration {
  on?: string;
  load?: boolean;
}

const SAVE_WORD_LIMIT = 64;

function buildSave(
  problems: string[],
  file: MenuFile,
  model: MenuModel,
  configuration: SaveConfiguration,
  profileCount: number,
  savedSettings: ModelSetting[],
): SaveModel {
  const words = Math.max(1, placeSavedBits(savedSettings).wordCount);
  const blocksStart = findBlocksStart(profileCount);
  const neededWords = blocksStart + words * Math.max(profileCount, 1);
  if (neededWords > SAVE_WORD_LIMIT)
    problems.push(
      `the saved settings need ${neededWords} words and the Zen keeps ${SAVE_WORD_LIMIT}: use fewer profiles or settings, or narrower numbers`,
    );
  return {
    on: configuration.on === "change" ? "change" : "close",
    shouldLoad: configuration.load !== false,
    id: buildSaveId(String(file["saveId"] ?? file["name"])),
    settings: savedSettings,
    profiles: profileCount,
    profileNames: (model.profiles?.names ?? []).map((name) => name.trim()),
  };
}

const SAVED_SETTINGS_LIMIT = 255;

const hasWalkedProfileRow = (grouped: ItemModel[][]) =>
  grouped.some((list) => list.some((item) => item.kind === KIND_NUMBER.PROFILE));

function checkSave(
  problems: string[],
  file: MenuFile,
  configuration: SaveConfiguration | null,
  profileCount: number,
  savedSettings: ModelSetting[],
  grouped: ItemModel[][],
) {
  const hasExplicitSave = file["save"] !== undefined && file["save"] !== false;
  if (profileCount > 0 && !configuration)
    problems.push('profiles keep their values by saving: add "save": {}');
  if (hasExplicitSave && !profileCount && savedSettings.length === 0)
    problems.push('"save" has nothing to save: the menu has no settings');
  if (
    configuration &&
    configuration.on !== undefined &&
    configuration.on !== "close" &&
    configuration.on !== "change"
  )
    problems.push('"save.on" is "close" or "change"');
  if (!configuration && hasWalkedProfileRow(grouped))
    problems.push('a profile row needs "profiles" and "save" in the menu file');
  if (configuration && savedSettings.length > SAVED_SETTINGS_LIMIT)
    problems.push(`"save" keeps up to ${SAVED_SETTINGS_LIMIT} settings`);
}

const findSavedSettings = (model: MenuModel) =>
  model.settings.filter(
    (setting, index) =>
      !setting.isHidden ||
      (setting.id.endsWith(HIGH_SUFFIX) && model.settings[index - 1]?.style === "range"),
  );
