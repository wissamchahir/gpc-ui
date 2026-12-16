import { isJsonList, isJsonObject, type Json } from "./json.ts";

export type Key = string | number;
export type Path = readonly Key[];

type Update = (value: Json | undefined) => Json | undefined;

function readChild(node: Json | undefined, key: Key): Json | undefined {
  if (typeof key === "number") return isJsonList(node) ? node[key] : undefined;
  return isJsonObject(node) ? node[key] : undefined;
}

export const readAt = (root: Json | undefined, path: Path): Json | undefined =>
  path.reduce(readChild, root);

function withoutKey(node: Json, key: Key): Json {
  if (isJsonList(node) && typeof key === "number") return node.toSpliced(key, 1);
  if (isJsonObject(node))
    return Object.fromEntries(Object.entries(node).filter(([name]) => name !== key));
  return node;
}

function withChild(node: Json, key: Key, child: Json): Json {
  if (isJsonList(node) && typeof key === "number") return node.with(key, child);
  if (isJsonObject(node)) return { ...node, [key]: child };
  return node;
}

const emptyContainerFor = (key: Key): Json => (typeof key === "number" ? [] : {});

export function updateAt(node: Json | undefined, path: Path, update: Update): Json | undefined {
  const [key, ...rest] = path;
  if (key === undefined) return update(node);
  const child = readChild(node, key);
  const next = updateAt(child, rest, update);
  if (next === child) return node;
  const parent = node ?? emptyContainerFor(key);
  return next === undefined ? withoutKey(parent, key) : withChild(parent, key, next);
}

export const samePath = (first: Path | null, second: Path | null): boolean =>
  first !== null &&
  second !== null &&
  first.length === second.length &&
  first.every((key, index) => key === second[index]);

export const startsWith = (path: Path, prefix: Path): boolean =>
  prefix.length <= path.length && prefix.every((key, index) => key === path[index]);

export const formatPath = (path: Path): string => path.join(".");

export const lastIndexOf = (path: Path): number | null => {
  const last = path.at(-1);
  return typeof last === "number" ? last : null;
};
