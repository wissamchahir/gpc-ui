import type { TopLevel } from "./ast.ts";

export function collectValueNames(topLevels: TopLevel[]): Set<string> {
  const names = new Set<string>();
  for (const topLevel of topLevels) {
    if (
      topLevel.kind === "define" ||
      topLevel.kind === "const" ||
      topLevel.kind === "function" ||
      topLevel.kind === "combo"
    )
      names.add(topLevel.name);
    if (topLevel.kind === "variable")
      topLevel.declaration.items.forEach((item) => names.add(item.name));
  }
  return names;
}

export function collectDeclaredNames(topLevels: TopLevel[]): Set<string> {
  const names = collectValueNames(topLevels);
  for (const topLevel of topLevels)
    if (topLevel.kind === "enum") topLevel.members.forEach((member) => names.add(member.name));
  return names;
}
