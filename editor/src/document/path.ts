import { isJsonList, isJsonObject, type Json } from "./json.ts";

export type PathSegment = string | number;
export type Path = readonly PathSegment[];

type Update = (value: Json | undefined) => Json | undefined;

function readChild(node: Json | undefined, segment: PathSegment): Json | undefined {
  if (typeof segment === "number") return isJsonList(node) ? node[segment] : undefined;
  return isJsonObject(node) ? node[segment] : undefined;
}

export const readAt = (root: Json | undefined, path: Path): Json | undefined =>
  path.reduce(readChild, root);

export function countAt(root: Json | undefined, path: Path): number {
  const list = readAt(root, path);
  return isJsonList(list) ? list.length : 0;
}

function removeSegment(node: Json, segment: PathSegment): Json {
  if (isJsonList(node) && typeof segment === "number") return node.toSpliced(segment, 1);
  if (isJsonObject(node))
    return Object.fromEntries(Object.entries(node).filter(([name]) => name !== segment));
  return node;
}

function setChild(node: Json, segment: PathSegment, child: Json): Json {
  if (isJsonList(node) && typeof segment === "number") return node.with(segment, child);
  if (isJsonObject(node)) return { ...node, [segment]: child };
  return node;
}

const createEmptyContainer = (segment: PathSegment): Json =>
  typeof segment === "number" ? [] : {};

export function updateAt(node: Json | undefined, path: Path, update: Update): Json | undefined {
  const [segment, ...rest] = path;
  if (segment === undefined) return update(node);
  const child = readChild(node, segment);
  const next = updateAt(child, rest, update);
  if (next === child) return node;
  const parent = node ?? createEmptyContainer(segment);
  return next === undefined ? removeSegment(parent, segment) : setChild(parent, segment, next);
}

export const isSamePath = (first: Path | null, second: Path | null): boolean =>
  first !== null &&
  second !== null &&
  first.length === second.length &&
  first.every((segment, index) => segment === second[index]);

export const hasPrefix = (path: Path, prefix: Path): boolean =>
  prefix.length <= path.length && prefix.every((segment, index) => segment === path[index]);

export const formatPath = (path: Path): string => path.join(".");

export const lastIndexOf = (path: Path): number | null => {
  const last = path.at(-1);
  return typeof last === "number" ? last : null;
};
