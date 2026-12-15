import { TITLE_POSITIONS } from "../options/catalog.ts";

export const isTitlePositionVertical = (position: number) =>
  TITLE_POSITIONS[position] === "left" || TITLE_POSITIONS[position] === "right";
