import { isMenuFile, type MenuFile } from "../document/menu-file.ts";
import { isJson } from "../document/json.ts";

export type BuildResult =
  | { readonly kind: "built"; readonly script: string; readonly bytes: number }
  | { readonly kind: "failed"; readonly problems: readonly string[] };

export type BuildRequest = { readonly identifier: number; readonly file: MenuFile };
export type BuildResponse = { readonly identifier: number; readonly result: BuildResult };

const isRecord = (value: unknown): value is Readonly<Record<string, unknown>> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export function readBuildRequest(value: unknown): BuildRequest | null {
  if (!isRecord(value)) return null;
  const identifier = value["identifier"];
  const file = value["file"];
  if (typeof identifier !== "number" || !isJson(file) || !isMenuFile(file)) return null;
  return { identifier, file };
}

function readResult(value: unknown): BuildResult | null {
  if (!isRecord(value)) return null;
  const script = value["script"];
  const bytes = value["bytes"];
  const problems = value["problems"];
  if (value["kind"] === "built" && typeof script === "string" && typeof bytes === "number")
    return { kind: "built", script, bytes };
  if (
    value["kind"] === "failed" &&
    Array.isArray(problems) &&
    problems.every((problem) => typeof problem === "string")
  )
    return { kind: "failed", problems };
  return null;
}

export function readBuildResponse(value: unknown): BuildResponse | null {
  if (!isRecord(value)) return null;
  const identifier = value["identifier"];
  const result = readResult(value["result"]);
  if (typeof identifier !== "number" || result === null) return null;
  return { identifier, result };
}
