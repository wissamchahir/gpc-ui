import { GENERATED_CONSTANTS } from "../../gpc/constants.generated.ts";
import type { LevelPart } from "./schema.ts";

export const readInput = (part: LevelPart) => GENERATED_CONSTANTS[`PS5_${part.input}`];

export const isStick = (part: LevelPart) =>
  readInput(part) >= GENERATED_CONSTANTS.PS5_RX && readInput(part) <= GENERATED_CONSTANTS.PS5_LY;
