import { GENERATED_CONSTANTS } from "../../gpc/constants.generated.ts";
import type { Part } from "./schema.ts";

type Level = Extract<Part, { kind: "level" }>;

export const readInput = (part: Level) => GENERATED_CONSTANTS[`PS5_${part.input}`];

export const isStick = (part: Level) =>
  readInput(part) >= GENERATED_CONSTANTS.PS5_RX && readInput(part) <= GENERATED_CONSTANTS.PS5_LY;
