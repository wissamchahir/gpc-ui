import { BOX_STYLES } from "../options/catalog.ts";

export const measureStyleBorder = (
  readOption: (part: string, property: string) => number,
  part: string,
) =>
  readOption(part, "style") === BOX_STYLES.indexOf("border")
    ? Math.max(1, readOption(part, "border"))
    : 0;
