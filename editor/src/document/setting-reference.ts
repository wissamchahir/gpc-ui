import { isJsonList, type Json } from "./json.ts";

const REFERENCE_NAME = "setting";
const SPECIAL_CHARACTERS = /[.*+?^${}()|[\]\\]/g;

const formatKey = (identifier: string): string => identifier.toUpperCase();

export const formatSettingName = (identifier: string): string =>
  `${REFERENCE_NAME}[${formatKey(identifier)}]`;

const escapeForPattern = (text: string): string => text.replace(SPECIAL_CHARACTERS, "\\$&");

function replaceInText(text: string, from: string, to: string): string {
  const pattern = new RegExp(
    `${REFERENCE_NAME}\\[(\\s*)${escapeForPattern(formatKey(from))}(\\s*)\\]`,
    "g",
  );
  return text.replace(pattern, `${REFERENCE_NAME}[$1${formatKey(to)}$2]`);
}

export function replaceSettingReferences(
  code: Json | undefined,
  from: string,
  to: string,
): Json | undefined {
  if (typeof code === "string") return replaceInText(code, from, to);
  if (isJsonList(code))
    return code.map((line) => (typeof line === "string" ? replaceInText(line, from, to) : line));
  return code;
}
