const ITEM_WORDS: Readonly<Record<string, string>> = { code: "code line" };

const singularize = (key: string): string =>
  ITEM_WORDS[key] ?? (key.endsWith("s") ? key.slice(0, -1) : key);

const joinPart = (where: string, part: string): string => {
  if (where === "") return part;
  return /\d$/.test(where) ? `${where}, ${part}` : `${where} ${part}`;
};

export const describePath = (path: readonly PropertyKey[]): string => {
  let where = "";
  for (let position = 0; position < path.length; position++) {
    const part = path[position];
    const key = String(part);
    const next = path[position + 1];
    if (typeof part === "number") where = joinPart(where, `cell ${part + 1}`);
    else if (typeof next === "number") {
      where = joinPart(where, `${singularize(key)} ${next + 1}`);
      position++;
    } else where = joinPart(where, key);
  }
  return where;
};
