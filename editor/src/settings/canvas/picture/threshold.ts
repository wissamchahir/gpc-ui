import { DARK, LIT, type Pixels } from "../../../design-system/pixel-field/pixels.ts";
import { createSequence } from "../../../sequence.ts";

const CHANNELS = 4;
const RED_WEIGHT = 299;
const GREEN_WEIGHT = 587;
const BLUE_WEIGHT = 114;
const WEIGHT = RED_WEIGHT + GREEN_WEIGHT + BLUE_WEIGHT;
export const MAXIMUM_CHANNEL = 255;
export const DEFAULT_THRESHOLD = 128;

type Image = Pick<ImageData, "width" | "height" | "data">;

export function thresholdImage({ width, height, data }: Image, threshold: number): Pixels {
  const columns = createSequence(width);
  const cutoff = threshold * WEIGHT * MAXIMUM_CHANNEL;
  return createSequence(height).map((y) =>
    columns
      .map((x) => {
        const start = (y * width + x) * CHANNELS;
        const red = data[start] ?? 0;
        const green = data[start + 1] ?? 0;
        const blue = data[start + 2] ?? 0;
        const alpha = data[start + 3] ?? 0;
        const light = red * RED_WEIGHT + green * GREEN_WEIGHT + blue * BLUE_WEIGHT;
        return light * alpha >= cutoff ? LIT : DARK;
      })
      .join(""),
  );
}
