const BITS_PER_BYTE = 8;
const FIRST_BIT_MASK = 0x80;
const BIT_INDEX_MASK = BITS_PER_BYTE - 1;
const BIT_INDEX_SHIFT = Math.log2(BITS_PER_BYTE);

export interface Bitmap {
  readonly width: number;
  readonly height: number;
  readonly lit: (x: number, y: number) => boolean;
}

export function buildBitmapFromRows(rows: string[]): Bitmap {
  const width = Math.max(...rows.map((row) => row.length));
  return {
    width,
    height: rows.length,
    lit: (x, y) => {
      const character = rows[y]?.[x] ?? ".";
      return character !== "." && character !== " ";
    },
  };
}

export function packBitmap(bitmap: Bitmap): number[] {
  const bytes = new Array<number>(Math.ceil((bitmap.width * bitmap.height) / BITS_PER_BYTE)).fill(
    0,
  );
  let bit = 0;
  for (let y = 0; y < bitmap.height; y++) {
    for (let x = 0; x < bitmap.width; x++) {
      if (bitmap.lit(x, y)) {
        const byteIndex = bit >> BIT_INDEX_SHIFT;
        bytes[byteIndex] = (bytes[byteIndex] ?? 0) | (FIRST_BIT_MASK >> (bit & BIT_INDEX_MASK));
      }
      bit++;
    }
  }
  return bytes;
}
