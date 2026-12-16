import { z } from "zod";
import { isJson, isRecord, isStringList, type Json } from "../document/json.ts";

const LARGEST_BOUND = 1e9;

export type Property =
  | { readonly kind: "hidden" }
  | { readonly kind: "boolean"; readonly defaultValue: Json | undefined }
  | {
      readonly kind: "choice";
      readonly options: readonly string[];
      readonly canHoldStructure: boolean;
      readonly defaultValue: Json | undefined;
    }
  | {
      readonly kind: "number";
      readonly isInteger: boolean;
      readonly minimum: number | undefined;
      readonly maximum: number | undefined;
      readonly defaultValue: Json | undefined;
    }
  | { readonly kind: "text"; readonly defaultValue: Json | undefined }
  | { readonly kind: "list"; readonly defaultValue: Json | undefined }
  | { readonly kind: "structure"; readonly defaultValue: Json | undefined };

type Schema = Readonly<Record<string, unknown>>;

const readBranches = (schema: Schema): readonly Schema[] => {
  const branches = schema["anyOf"];
  return Array.isArray(branches) ? branches.filter(isRecord) : [];
};

const readStrings = (value: unknown): readonly string[] | null =>
  isStringList(value) ? value : null;

const readBound = (value: unknown): number | undefined =>
  typeof value === "number" && Number.isFinite(value) && Math.abs(value) < LARGEST_BOUND
    ? value
    : undefined;

function readOptions(schema: Schema): readonly string[] | null {
  const own = readStrings(schema["enum"]);
  if (own !== null) return own;
  const branch = readBranches(schema).find((candidate) => readStrings(candidate["enum"]) !== null);
  return branch === undefined ? null : readStrings(branch["enum"]);
}

const isListOfText = (schema: Schema): boolean => {
  const items = schema["items"];
  return schema["type"] === "array" && isRecord(items) && items["type"] === "string";
};

function readProperty(value: unknown): Property {
  if (!isRecord(value)) return { kind: "structure", defaultValue: undefined };
  if ("not" in value) return { kind: "hidden" };
  const defaultValue = isJson(value["default"]) ? value["default"] : undefined;
  const type = value["type"];
  const branches = readBranches(value);
  if (type === "boolean" || branches.some((branch) => branch["type"] === "boolean"))
    return { kind: "boolean", defaultValue };
  const options = readOptions(value);
  if (options !== null && (type === "string" || branches.length > 0))
    return { kind: "choice", options, canHoldStructure: branches.length > 0, defaultValue };
  if (type === "number" || type === "integer")
    return {
      kind: "number",
      isInteger: type === "integer",
      minimum: readBound(value["minimum"]),
      maximum: readBound(value["maximum"]),
      defaultValue,
    };
  if (type === "string") return { kind: "text", defaultValue };
  if (isListOfText(value)) return { kind: "list", defaultValue };
  return { kind: "structure", defaultValue };
}

function findPropertySchemas(json: unknown): Schema {
  if (!isRecord(json)) return {};
  const own = json["properties"];
  if (isRecord(own)) return own;
  const objectBranch = readBranches(json).find((branch) => branch["type"] === "object");
  const nested = objectBranch?.["properties"];
  return isRecord(nested) ? nested : {};
}

export function readProperties(schema: z.core.$ZodType): ReadonlyMap<string, Property> {
  const json: unknown = z.toJSONSchema(schema, { unrepresentable: "any", io: "input" });
  return new Map(
    Object.entries(findPropertySchemas(json)).map(([key, value]) => [key, readProperty(value)]),
  );
}
