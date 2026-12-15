import { listUserExpressions, mapTopLevels } from "../../syntax/user-top-levels.ts";
import { isPure } from "../../analysis/purity.ts";
import { mapExpressionTree } from "../../../gpc/traverse.ts";
import { visitExpression } from "../../analysis/visit-expression.ts";
import { evaluateConstant } from "../../folding/constants.ts";
import { dropUnreachable } from "../../calls/reachability.ts";
import type { Facts } from "../../analysis/facts.ts";
import type { Expression, TopLevel } from "../../../gpc/ast.ts";

interface VariableUse {
  reads: Map<string, number>;
  writes: Map<string, (Expression | null)[]>;
  calls: Map<string, number>;
}

function collectUsage(topLevels: TopLevel[]): VariableUse {
  const usage: VariableUse = { reads: new Map(), writes: new Map(), calls: new Map() };
  const visitor = {
    read: (name: string) => usage.reads.set(name, (usage.reads.get(name) ?? 0) + 1),
    write: (name: string, value: Expression | null) =>
      usage.writes.set(name, [...(usage.writes.get(name) ?? []), value]),
    call: (name: string) => usage.calls.set(name, (usage.calls.get(name) ?? 0) + 1),
  };
  listUserExpressions(topLevels, (expression) => visitExpression(expression, visitor));
  return usage;
}

interface GlobalStores {
  readonly constantVariables: Map<string, number>;
  readonly writeOnly: Set<string>;
}

export function findGlobalStores(
  topLevels: TopLevel[],
  facts: Pick<Facts, "arraySizes" | "arrays" | "functions" | "pinned" | "scalars">,
): GlobalStores {
  const usage = collectUsage(dropUnreachable(topLevels, facts));
  const constantVariables = new Map<string, number>();
  for (const [name, initializer] of facts.scalars) {
    const writes = usage.writes.get(name) ?? [];
    if (writes.every((written) => written && evaluateConstant(written, facts) === initializer))
      constantVariables.set(name, initializer);
  }
  const writeOnly = new Set<string>();
  for (const name of [...facts.scalars.keys(), ...facts.arraySizes.keys()])
    if (!constantVariables.has(name) && !usage.reads.get(name) && usage.writes.get(name))
      writeOnly.add(name);
  return { constantVariables, writeOnly };
}

export function removeGlobalStores(
  topLevels: TopLevel[],
  { constantVariables, writeOnly }: GlobalStores,
  facts: Pick<Facts, "functions" | "pureFunctions">,
): TopLevel[] {
  const stripAssignment = (expression: Expression): Expression => {
    if (expression.kind !== "assign" || expression.operator !== "=") return expression;
    const target = expression.target;
    if (
      target.kind === "identifier" &&
      (constantVariables.has(target.name) || writeOnly.has(target.name))
    )
      return expression.value;
    if (
      target.kind === "index" &&
      writeOnly.has(target.name) &&
      target.index.every((index) => isPure(index, facts))
    )
      return expression.value;
    return expression;
  };
  return mapTopLevels(topLevels, (expression) => mapExpressionTree(expression, stripAssignment));
}
