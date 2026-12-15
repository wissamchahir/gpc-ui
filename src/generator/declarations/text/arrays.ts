import { buildLengthArray, buildStringArray } from "../arrays.ts";

export const buildTextArrays = (
  textName: string,
  lengthName: string,
  values: readonly string[],
) => [buildStringArray(textName, values), buildLengthArray(lengthName, values)];
