import { isJsonList, isJsonObject, type Json } from "./json.ts";
import type { MenuFile } from "./menu-file.ts";
import { readAt, type Path } from "./path.ts";

export const IDENTIFIER_KEY = "id";

const NUMBERED_SUFFIX = /_\d+$/;
const NON_IDENTIFIER_RUNS = /[^a-z0-9]+/g;
const EDGE_UNDERSCORES = /^_+|_+$/g;
const LETTER_START = /^[a-z]/;
const NUMBER_PREFIX = "s_";
const FIRST_NUMBER = 2;

export function collectIdentifiers(node: Json): ReadonlySet<string> {
  if (isJsonList(node)) return new Set(node.flatMap((child) => [...collectIdentifiers(child)]));
  if (!isJsonObject(node)) return new Set();
  const own = node[IDENTIFIER_KEY];
  const nested = Object.values(node).flatMap((child) => [...collectIdentifiers(child)]);
  return new Set(typeof own === "string" ? [own, ...nested] : nested);
}

export function readIdentifier(file: MenuFile, path: Path): string | null {
  const node = readAt(file, path);
  const identifier = isJsonObject(node) ? node[IDENTIFIER_KEY] : undefined;
  return typeof identifier === "string" ? identifier : null;
}

export function createUniqueIdentifier(base: string, taken: ReadonlySet<string>): string {
  if (!taken.has(base)) return base;
  let number = FIRST_NUMBER;
  while (taken.has(`${base}_${number}`)) number += 1;
  return `${base}_${number}`;
}

export function convertToIdentifier(name: string): string | null {
  const identifier = name
    .toLowerCase()
    .replace(NON_IDENTIFIER_RUNS, "_")
    .replace(EDGE_UNDERSCORES, "");
  if (identifier === "") return null;
  return LETTER_START.test(identifier) ? identifier : `${NUMBER_PREFIX}${identifier}`;
}

export function createNamedIdentifier(
  name: string | null,
  fallback: string,
  taken: ReadonlySet<string>,
): string {
  const base = name === null ? null : convertToIdentifier(name);
  return createUniqueIdentifier(base ?? fallback, taken);
}

const removeNumberedSuffix = (identifier: string): string =>
  identifier.replace(NUMBERED_SUFFIX, "");

export function renameIdentifiers(node: Json, taken: ReadonlySet<string>): Json {
  const used = new Set(taken);
  const rename = (value: Json): Json => {
    if (isJsonList(value)) return value.map(rename);
    if (!isJsonObject(value)) return value;
    const copy = Object.fromEntries(
      Object.entries(value).map(([key, child]) => [key, rename(child)]),
    );
    const own = copy[IDENTIFIER_KEY];
    if (typeof own !== "string") return copy;
    const fresh = createUniqueIdentifier(removeNumberedSuffix(own), used);
    used.add(fresh);
    return { ...copy, [IDENTIFIER_KEY]: fresh };
  };
  return rename(node);
}
