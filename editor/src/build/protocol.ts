import type { CheckedScript } from "gpc-ui/generator/generate/check-script.ts";
import type { Problem } from "gpc-ui/generator/menu/problem.ts";
import { isMenuFile, type MenuFile } from "../document/menu-file.ts";
import { isJson, isRecord } from "../document/json.ts";

export type BuildResult =
  | { readonly kind: "built"; readonly output: CheckedScript }
  | { readonly kind: "failed"; readonly problems: readonly Problem[] };

export type BuildRequest = { readonly identifier: number; readonly file: MenuFile };
export type BuildResponse = { readonly identifier: number; readonly result: BuildResult };

export function readBuildRequest(value: unknown): BuildRequest | null {
  if (!isRecord(value)) return null;
  const identifier = value["identifier"];
  const file = value["file"];
  if (typeof identifier !== "number" || !isJson(file) || !isMenuFile(file)) return null;
  return { identifier, file };
}

const isPathSegment = (value: unknown): value is string | number =>
  typeof value === "string" || typeof value === "number";

const isOverflow = (value: unknown): boolean =>
  value === undefined ||
  (isRecord(value) && typeof value["length"] === "number" && typeof value["limit"] === "number");

const isProblem = (value: unknown): value is Problem =>
  isRecord(value) &&
  typeof value["message"] === "string" &&
  Array.isArray(value["path"]) &&
  value["path"].every(isPathSegment) &&
  isOverflow(value["overflow"]);

const isProblemList = (value: unknown): value is readonly Problem[] =>
  Array.isArray(value) && value.every(isProblem);

function isCheckedScript(value: unknown): value is CheckedScript {
  if (!isRecord(value) || typeof value["script"] !== "string") return false;
  const budget = value["budget"];
  return (
    isRecord(budget) &&
    typeof budget["bytecode"] === "number" &&
    typeof budget["variables"] === "number" &&
    typeof budget["stack"] === "number"
  );
}

function readResult(value: unknown): BuildResult | null {
  if (!isRecord(value)) return null;
  const output = value["output"];
  const problems = value["problems"];
  if (value["kind"] === "built" && isCheckedScript(output)) return { kind: "built", output };
  if (value["kind"] === "failed" && isProblemList(problems)) return { kind: "failed", problems };
  return null;
}

export function readBuildResponse(value: unknown): BuildResponse | null {
  if (!isRecord(value)) return null;
  const identifier = value["identifier"];
  const result = readResult(value["result"]);
  if (typeof identifier !== "number" || result === null) return null;
  return { identifier, result };
}
