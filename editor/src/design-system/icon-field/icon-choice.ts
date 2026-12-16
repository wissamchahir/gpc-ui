export type IconValue = string | readonly string[] | null;

export const NONE = "none";
export const DRAW = "draw";

export const readIconChoice = (value: IconValue): string => {
  if (value === null) return NONE;
  return typeof value === "string" ? value : DRAW;
};
