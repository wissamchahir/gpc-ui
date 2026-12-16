import type { Table } from "../../design-system/table-field/table-field.tsx";

export const readText = (value: unknown): string => (typeof value === "string" ? value : "");

export const readNumber = (value: unknown): number | null =>
  typeof value === "number" ? value : null;

export const readChoice = (value: unknown): string | null =>
  typeof value === "string" ? value : null;

export const readStrings = (value: unknown): readonly string[] =>
  Array.isArray(value) ? value.filter((entry) => typeof entry === "string") : [];

export const readObjects = <Entry extends object>(value: unknown): readonly Entry[] =>
  Array.isArray(value) ? value.filter((entry) => typeof entry === "object" && entry !== null) : [];

export const readRecord = <Entry extends object>(value: unknown): Entry =>
  (typeof value === "object" && value !== null && !Array.isArray(value) ? value : {}) as Entry;

export const readRows = (value: unknown): Table["rows"] =>
  Array.isArray(value) ? value.filter((row) => Array.isArray(row)) : [];
