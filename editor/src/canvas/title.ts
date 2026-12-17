import type { Entry } from "./selection.ts";
import { LABELS } from "./templates.ts";

export function readTitle(entry: Entry) {
  const part = entry.given;
  if (!part) return "Unknown part";
  if (part.kind === "text" && part.text) return part.text;
  if (part.kind === "level") return part.input;
  if (part.kind === "value") {
    switch (part.source) {
      case "script":
        return "Script name";
      case "profile":
        return "Profile name";
      case "setting":
        return part.setting;
      default:
        return part satisfies never;
    }
  }
  return LABELS[part.kind];
}
