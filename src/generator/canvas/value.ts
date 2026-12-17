import { LOW_SUFFIX } from "../declarations/range-suffixes.ts";
import { formatNumber } from "../menu/measure/geometry.ts";
import type { Profiles, Setting } from "../menu/model.ts";
import { listSeveralTexts } from "../several/header.ts";
import type { ValuePart } from "./schema.ts";

export interface Sources {
  readonly name: string;
  readonly profiles: Profiles | null;
  readonly settings: readonly Setting[];
}

export type Value =
  | { kind: "script" | "profile"; texts: string[] }
  | { kind: "options" | "several"; setting: Setting; texts: string[] }
  | { kind: "number" | "range"; setting: Setting };

function readSetting(setting: Setting): Value | null {
  switch (setting.style) {
    case "switch":
    case "choice":
      return { kind: "options", setting, texts: setting.options };
    case "several":
      return {
        kind: "several",
        setting,
        texts: listSeveralTexts(setting.options.length),
      };
    case "number":
    case "bar":
      return { kind: "number", setting };
    case "range":
      return { kind: "range", setting };
    case "profile":
      return null;
    default:
      return setting.style satisfies never;
  }
}

export function findValue(part: ValuePart, sources: Sources): Value | null {
  switch (part.source) {
    case "script":
      return { kind: "script", texts: [sources.name] };
    case "profile":
      return sources.profiles
        ? { kind: "profile", texts: sources.profiles.names.map((name) => name.trim()) }
        : null;
    case "setting": {
      const identifier = part.setting.toLowerCase();
      const found = sources.settings.find(
        (setting) =>
          !setting.isHidden &&
          (setting.id === identifier ||
            (setting.style === "range" && setting.id === identifier + LOW_SUFFIX)),
      );
      return found ? readSetting(found) : null;
    }
    default:
      return part satisfies never;
  }
}

const RANGE_SEPARATOR = "-";

export function countValueCharacters(value: Value) {
  if ("texts" in value) return Math.max(...value.texts.map((text) => text.length));
  const { minimum, maximum, decimals, unit } = value.setting;
  const widest = Math.max(
    formatNumber(minimum, decimals).length,
    formatNumber(maximum, decimals).length,
  );
  return (value.kind === "range" ? widest * 2 + RANGE_SEPARATOR.length : widest) + unit.length;
}
