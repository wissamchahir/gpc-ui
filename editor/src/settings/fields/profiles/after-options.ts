import type { Option } from "../../../design-system/option.ts";

export const AFTER_OPTIONS: readonly Option<string>[] = [
  { value: "stay", label: "Stay here" },
  { value: "back", label: "Go back" },
  { value: "home", label: "Go to first screen" },
  { value: "close", label: "Close the menu" },
];
