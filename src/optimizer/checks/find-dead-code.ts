import type { FunctionTopLevel } from "../syntax/user-top-levels.ts";
import { collectReachable } from "../../gpc/analysis/collect-reachable.ts";
import { diagnoseSource, parseSourceOrThrow } from "../../gpc/analyze-source.ts";
import type { Expression, Statement, TopLevel } from "../../gpc/ast.ts";

interface References {
  readonly reads: Set<string>;
  readonly referenced: Set<string>;
  readonly calls: Set<string>;
}

function isSyntaxNode(value: object): value is Expression | Statement | TopLevel {
  return "kind" in value;
}

function collectReferences(value: unknown, references: References): void {
  if (Array.isArray(value)) {
    value.forEach((element) => collectReferences(element, references));
    return;
  }
  if (typeof value !== "object" || value === null) return;
  if (isSyntaxNode(value)) {
    if (value.kind === "assign" && value.operator === "=") {
      const { target } = value;
      if ("name" in target) references.referenced.add(target.name);
      if (target.kind === "index") collectReferences(target.index, references);
      collectReferences(value.value, references);
      return;
    }
    if (value.kind === "identifier" || value.kind === "index") {
      references.reads.add(value.name);
      references.referenced.add(value.name);
      if (value.kind === "identifier") return;
    }
    if (value.kind === "call") references.calls.add(value.name);
  }
  for (const child of Object.values(value)) {
    if (typeof child === "object") collectReferences(child, references);
  }
}

function collectReachableFunctions(
  declarations: readonly TopLevel[],
  functions: ReadonlyMap<string, FunctionTopLevel>,
  references: References,
): Set<string> {
  const listCalledFunctions = (body: Statement[]): string[] => {
    collectReferences(body, references);
    return [...references.calls].filter((name) => functions.has(name));
  };
  const roots = declarations.flatMap((declaration) =>
    declaration.kind === "main" || declaration.kind === "init" || declaration.kind === "combo"
      ? listCalledFunctions(declaration.body)
      : [],
  );
  return collectReachable(roots, (name) => listCalledFunctions(functions.get(name)?.body ?? []));
}

function collectInitializers(declarations: readonly TopLevel[], references: References): void {
  const expanded = new Set<string>();
  for (let hasChanges = true; hasChanges;) {
    hasChanges = false;
    for (const declaration of declarations) {
      if (
        declaration.kind !== "variable" &&
        declaration.kind !== "define" &&
        declaration.kind !== "const"
      )
        continue;
      const names =
        declaration.kind === "variable"
          ? declaration.declaration.items.map((item) => item.name)
          : [declaration.name];
      const key = names.join(",");
      if (!key || expanded.has(key) || !names.some((name) => references.referenced.has(name)))
        continue;
      expanded.add(key);
      const values =
        declaration.kind === "variable"
          ? declaration.declaration.items.map((item) => [item.size, item.initializer])
          : declaration.value;
      collectReferences(values, references);
      hasChanges = true;
    }
  }
}

export function findDeadCode(source: string): string[] {
  const declarations = parseSourceOrThrow(source);
  const functions = new Map<string, FunctionTopLevel>();
  for (const declaration of declarations)
    if (declaration.kind === "function") functions.set(declaration.name, declaration);
  const references: References = { reads: new Set(), referenced: new Set(), calls: new Set() };
  const reached = collectReachableFunctions(declarations, functions, references);
  collectInitializers(declarations, references);
  const problems: string[] = [];
  for (const name of functions.keys())
    if (!reached.has(name)) problems.push(`function ${name} is never called`);
  for (const declaration of declarations) {
    if (declaration.kind === "variable")
      for (const item of declaration.declaration.items)
        if (!references.reads.has(item.name)) problems.push(`variable ${item.name} is never read`);
    if (declaration.kind === "const" && !references.referenced.has(declaration.name))
      problems.push(`const ${declaration.name} is never used`);
    if (declaration.kind === "define" && !references.referenced.has(declaration.name))
      problems.push(`define ${declaration.name} is never used`);
    if (declaration.kind === "enum")
      for (const member of declaration.members)
        if (!references.referenced.has(member.name))
          problems.push(`enum member ${member.name} is never used`);
  }
  for (const diagnostic of diagnoseSource(source))
    problems.push(
      `${diagnostic.severity} ${diagnostic.code ?? ""} line ${diagnostic.line}: ${diagnostic.message}`,
    );
  return problems;
}
