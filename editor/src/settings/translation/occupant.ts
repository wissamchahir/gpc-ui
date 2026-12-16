import type { Json } from "../../document/json.ts";

export type Occupant = {
  readonly key: string;
  readonly isOccupied: (value: Json | undefined) => boolean;
};

const isFilled = (value: Json | undefined): boolean =>
  value !== undefined &&
  value !== null &&
  value !== false &&
  value !== "" &&
  !(Array.isArray(value) && value.length === 0);

export const filled = (key: string): Occupant => ({ key, isOccupied: isFilled });

export const equal = (key: string, expected: Json): Occupant => ({
  key,
  isOccupied: (value) => value === expected,
});

export const differing = (key: string, expected: Json): Occupant => ({
  key,
  isOccupied: (value) => value !== expected,
});

export const given = (key: string): Occupant => ({
  key,
  isOccupied: (value) => value !== undefined,
});

export const missing = (key: string): Occupant => ({
  key,
  isOccupied: (value) => value === undefined || value === 0,
});
