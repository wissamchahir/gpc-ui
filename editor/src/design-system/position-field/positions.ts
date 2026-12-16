import type { Option } from "../option.ts";

export const POSITIONS: readonly Option<string>[] = [
  { value: "topLeft", label: "Top left" },
  { value: "top", label: "Top" },
  { value: "topRight", label: "Top right" },
  { value: "left", label: "Left" },
  { value: "center", label: "Center" },
  { value: "right", label: "Right" },
  { value: "bottomLeft", label: "Bottom left" },
  { value: "bottom", label: "Bottom" },
  { value: "bottomRight", label: "Bottom right" },
];
