import type { MenuFile } from "../../generate/menu-file.ts";
import { mention } from "../../menu/mention.ts";
import type { Problem } from "../../menu/problem.ts";
import type { SaveModel } from "../../resolve/model.ts";
import type { MenuModel, ModelSetting } from "../state.ts";
import { placeSavedBits, buildSaveId } from "../../save/bits.ts";
import { findBlocksStart } from "../../save/blocks.ts";
import { HIGH_SUFFIX } from "../../declarations/range-suffixes.ts";

export function readSave(problems: Problem[], file: MenuFile, model: MenuModel): SaveModel | null {
  const profileCount = model.profiles?.count ?? 0;
  const configuration = file["save"] === false ? null : (file["save"] ?? {});
  const savedSettings = findSavedSettings(model);
  checkSave(problems, file, configuration, profileCount, savedSettings);
  if (!configuration || (savedSettings.length === 0 && profileCount === 0)) return null;
  return buildSave(problems, file, model, configuration, profileCount, savedSettings);
}

interface SaveConfiguration {
  on?: string;
  load?: boolean;
}

const SAVE_KEY = "save";
const SAVE_WORD_LIMIT = 64;

function buildSave(
  problems: Problem[],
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
    problems.push({
      path: file["save"] === undefined ? [] : [SAVE_KEY],
      message: `The saved settings take ${neededWords} words, and the Zen keeps ${SAVE_WORD_LIMIT}. Use fewer profiles or settings, or numbers with a smaller range.`,
    });
  return {
    hasFreeWord: neededWords < SAVE_WORD_LIMIT,
    on: configuration.on === "change" ? "change" : "close",
    shouldLoad: configuration.load !== false,
    id: buildSaveId(String(file["saveId"] ?? file["name"])),
    settings: savedSettings,
    profiles: profileCount,
    profileNames: (model.profiles?.names ?? []).map((name) => name.trim()),
  };
}

const SAVED_SETTINGS_LIMIT = 255;

function checkSave(
  problems: Problem[],
  file: MenuFile,
  configuration: SaveConfiguration | null,
  profileCount: number,
  savedSettings: ModelSetting[],
) {
  const hasExplicitSave = file["save"] !== undefined && file["save"] !== false;
  if (profileCount > 0 && !configuration)
    problems.push({
      path: ["profiles"],
      message: `Profiles need saving to keep their values. Turn on ${mention(SAVE_KEY)}.`,
    });
  if (hasExplicitSave && !profileCount && savedSettings.length === 0)
    problems.push({
      path: [SAVE_KEY],
      message: "There's nothing to save, because the menu has no settings. Add a setting.",
    });
  if (
    configuration &&
    configuration.on !== undefined &&
    configuration.on !== "close" &&
    configuration.on !== "change"
  )
    problems.push({
      path: [SAVE_KEY, "on"],
      message: "Pick when to save: when the menu closes or when a setting changes.",
    });
  if (configuration && savedSettings.length > SAVED_SETTINGS_LIMIT)
    problems.push({
      path: [SAVE_KEY],
      message: `Saving keeps up to ${SAVED_SETTINGS_LIMIT} settings, and the menu has ${savedSettings.length}. Take out some settings.`,
    });
}

const findSavedSettings = (model: MenuModel) =>
  model.settings.filter(
    (setting, index) =>
      !setting.isHidden ||
      (setting.id.endsWith(HIGH_SUFFIX) && model.settings[index - 1]?.style === "range"),
  );
