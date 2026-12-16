import { formatQuotedList } from "../words/quoted-list.ts";

const MENTION_START = "\u0003";
const LIST_START = "\u0005";
const LIST_SEPARATOR = "\u0006";
const MENTION_END = "\u0004";
const MENTION_PATTERN = new RegExp(`${MENTION_START}([^${MENTION_END}]+)${MENTION_END}`, "g");
const LIST_PATTERN = new RegExp(`${LIST_START}([^${MENTION_END}]+)${MENTION_END}`, "g");

const keepAsWritten = (name: string): string => name;

export const mention = (key: string): string => `${MENTION_START}${key}${MENTION_END}`;

export const mentionList = (keys: readonly string[], conjunction = "or"): string =>
  `${LIST_START}${[conjunction, ...keys].join(LIST_SEPARATOR)}${MENTION_END}`;

function nameList(list: string, name: (key: string) => string): string {
  const [conjunction = "or", ...keys] = list.split(LIST_SEPARATOR);
  const names = [...new Set(keys.map(name))];
  return formatQuotedList(names, conjunction, keepAsWritten);
}

export const replaceMentions = (message: string, name: (key: string) => string): string =>
  message
    .replace(LIST_PATTERN, (_, list: string) => nameList(list, name))
    .replace(MENTION_PATTERN, (_, key: string) => name(key));
