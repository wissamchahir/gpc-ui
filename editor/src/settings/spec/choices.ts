import type { Choice } from "./choice.ts";

export const ALIGNMENTS: readonly Choice[] = [
  { value: "left", label: "Left" },
  { value: "center", label: "Center" },
  { value: "right", label: "Right" },
];

export const TEXT_SIZES: readonly Choice[] = [
  { value: "small", label: "Small" },
  { value: "medium", label: "Medium" },
  { value: "large", label: "Large" },
];

export const TEXT_SIZES_WITH_AUTO: readonly Choice[] = [
  { value: "auto", label: "Auto" },
  ...TEXT_SIZES,
];

export const COMPLETIONS: readonly Choice[] = [
  { value: "back", label: "Go back" },
  { value: "close", label: "Close menu" },
  { value: "reset", label: "Reset menu" },
];

export const VALUE_STYLES: readonly Choice[] = [
  { value: "plain", label: "Plain" },
  { value: "boxed", label: "Boxed" },
];

export const AFTER_PICKS: readonly Choice[] = [
  { value: "stay", label: "Stay" },
  { value: "back", label: "Go back" },
  { value: "home", label: "Go home" },
  { value: "close", label: "Close menu" },
];
