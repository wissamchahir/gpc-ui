interface Grouping {
  parent: object | null;
  depth: number;
}

const groupings = new WeakMap<object, Grouping>();

const isGroup = <Item>(item: Item): item is Item & { header: string; items: Item[] } =>
  typeof item === "object" &&
  item !== null &&
  "header" in item &&
  typeof item.header === "string" &&
  "items" in item &&
  Array.isArray(item.items);

export function flattenGroups<Item>(
  items: Item[],
  parent: object | null = null,
  depth = 0,
): Item[] {
  const flat: Item[] = [];
  for (const item of items) {
    if (typeof item === "object" && item !== null) groupings.set(item, { parent, depth });
    flat.push(item);
    if (isGroup(item)) flat.push(...flattenGroups(item.items, item, depth + 1));
  }
  return flat;
}

export const findGrouping = (item: object): Grouping =>
  groupings.get(item) ?? { parent: null, depth: 0 };
