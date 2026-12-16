export type Words = Readonly<Record<string, string | Readonly<Record<string, string>>>>;

type WordAddress = { readonly group: string | null; readonly key: string };

const omitKey = <Value>(record: Readonly<Record<string, Value>>, key: string) =>
  Object.fromEntries(Object.entries(record).filter(([name]) => name !== key));

const readGroup = (words: Words, group: string): Readonly<Record<string, string>> => {
  const value = words[group];
  return typeof value === "object" ? value : {};
};

export function readWord(words: Words, { group, key }: WordAddress): string {
  if (group === null) {
    const value = words[key];
    return typeof value === "string" ? value : "";
  }
  return readGroup(words, group)[key] ?? "";
}

export function writeWord(words: Words, { group, key }: WordAddress, text: string): Words {
  if (group === null) {
    const rest = omitKey(words, key);
    return text === "" ? rest : { ...rest, [key]: text };
  }
  const others = omitKey(readGroup(words, group), key);
  const next = text === "" ? others : { ...others, [key]: text };
  const rest = omitKey(words, group);
  return Object.keys(next).length === 0 ? rest : { ...rest, [group]: next };
}
