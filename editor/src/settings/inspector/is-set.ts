import type { JsonObject } from "../../document/json.ts";

export const isAnySet = (node: JsonObject, keys: readonly string[]): boolean =>
  keys.some((key) => node[key] !== undefined);
