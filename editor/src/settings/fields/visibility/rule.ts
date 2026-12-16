import type { Option } from "../../../design-system/option.ts";
import type { Visibility } from "./visibility.ts";

export type Rule = "always" | "settingOn" | "settingOff" | "playstation" | "ps5" | "xbox";

export const RULES: readonly Option<Rule>[] = [
  { value: "always", label: "Always" },
  { value: "settingOn", label: "When a setting is on" },
  { value: "settingOff", label: "When a setting is off" },
  { value: "playstation", label: "On PlayStation" },
  { value: "ps5", label: "On PS5" },
  { value: "xbox", label: "On Xbox" },
];

export function readRule(visibility: Visibility): Rule {
  switch (visibility.kind) {
    case "always":
      return "always";
    case "setting":
      return visibility.isOn ? "settingOn" : "settingOff";
    case "controller":
      return visibility.controller;
  }
}

export function applyRule(rule: Rule, previous: Visibility): Visibility {
  const setting = previous.kind === "setting" ? previous.setting : null;
  switch (rule) {
    case "always":
      return { kind: "always" };
    case "settingOn":
    case "settingOff":
      return { kind: "setting", setting, isOn: rule === "settingOn", hint: "" };
    case "playstation":
    case "ps5":
    case "xbox":
      return { kind: "controller", controller: rule, hint: "" };
  }
}
