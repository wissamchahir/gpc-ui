import { buildBitmapFromRows, packBitmap } from "../picture/image.ts";
import type { Bitmap } from "../picture/image.ts";

const EMPTY_PICTURE_ROWS = ["."];

const formatHexadecimal = (value: number) => `0x${value.toString(16).padStart(2, "0")}`;

const buildPictureBitmap = (rows: string[]) =>
  buildBitmapFromRows(rows.length ? rows : EMPTY_PICTURE_ROWS);

const describeImage = (bitmap: Bitmap, bitmapToPack: Bitmap) => ({
  width: bitmap.width,
  height: bitmap.height,
  record: `{ ${bitmap.width}, ${bitmap.height}, ${packBitmap(bitmapToPack).map(formatHexadecimal).join(", ")} }`,
});

export const buildImageRecord = (rows: string[]) => {
  const bitmap = buildPictureBitmap(rows);
  return describeImage(bitmap, bitmap);
};

export const buildInvertedImageRecord = (rows: string[]) => {
  const bitmap = buildPictureBitmap(rows);
  return describeImage(bitmap, {
    ...bitmap,
    lit: (horizontal, vertical) => !bitmap.lit(horizontal, vertical),
  });
};
