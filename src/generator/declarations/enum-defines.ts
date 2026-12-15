export const buildEnumDefines = (prefix: string, names: readonly string[]) =>
  names.map((name, index) => `define ${prefix}_${name.toUpperCase()} = ${index};`);
