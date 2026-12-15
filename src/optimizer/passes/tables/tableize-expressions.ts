import { collectValueNames } from "../../../gpc/declared-names.ts";
import { COLLISION_SUFFIX, isUserTopLevel, mapTopLevels } from "../../syntax/user-top-levels.ts";
import { evaluateWithEnvironment } from "../../folding/bindings.ts";
import { weighExpression } from "../../expression/weight.ts";
import { getSingleIndex } from "../../folding/fold.ts";
import { forEachExpression, mapExpressionTree, mapOuter } from "../../../gpc/traverse.ts";
import { visitExpression } from "../../analysis/visit-expression.ts";
import { createIdentifier, createNumber, NO_POSITION } from "../../syntax/create-nodes.ts";
import { getSmallestType } from "../../syntax/numeric-tables.ts";
import type { FoldingFacts } from "../../analysis/facts.ts";
import type { Expression, TopLevel } from "../../../gpc/ast.ts";

const MINIMUM_TABLEIZED_WEIGHT = 4;

const TABLE_CALL_SAVING = 4;

const TABLE_CALL_OVERHEAD = 7;

const TABLE_DECLARATION_COST = 4;

const MINIMUM_TABLE_SAVING = 3;

const TABLE_NAME_PREFIX = "TABLE_";

interface Candidate {
  values: number[];
  index: string;
  uses: number;
  saving: number;
  reads: Map<string, number>;
}

function forEachTableRead(expression: Expression, visit: (name: string) => void): void {
  mapExpressionTree(expression, (node) => {
    if (node.kind === "index") visit(node.name);
    return node;
  });
}

export function tableizeExpressions(topLevels: TopLevel[], facts: FoldingFacts): TopLevel[] {
  const taken = collectValueNames(topLevels);
  const analyseTable = (
    expression: Expression,
  ): { index: string | undefined; tables: Set<string>; isValid: boolean } => {
    const found: { index: string | undefined; tables: Set<string>; isValid: boolean } = {
      index: undefined,
      tables: new Set<string>(),
      isValid: true,
    };
    const visit = (node: Expression): void => {
      switch (node.kind) {
        case "number":
          return;
        case "identifier":
          if (!facts.defines.has(node.name) && !facts.constantVariables.has(node.name))
            found.isValid = false;
          return;
        case "index": {
          const sole = getSingleIndex(node);
          if (
            sole?.kind === "identifier" &&
            facts.arrays.has(node.name) &&
            !facts.defines.has(sole.name) &&
            (found.index === undefined || found.index === sole.name)
          ) {
            found.index = sole.name;
            found.tables.add(node.name);
          } else if (sole?.kind === "index" && facts.arrays.has(node.name)) visit(sole);
          else found.isValid = false;
          return;
        }
        case "call":
          if (facts.functions.has(node.name) && facts.pureFunctions.has(node.name))
            node.argumentList.forEach(visit);
          else found.isValid = false;
          return;
        case "unary":
          visit(node.expression);
          return;
        case "binary":
          visit(node.left);
          visit(node.right);
          return;
        case "conditional":
          visit(node.condition);
          visit(node.whenTrue);
          visit(node.whenFalse);
          return;
        case "string":
        case "update":
        case "assign":
        case "sizeof":
        case "address":
          found.isValid = false;
          return;
        default: {
          const unreachable: never = node;
          return unreachable;
        }
      }
    };
    visit(expression);
    return found;
  };
  const candidates = new Map<string, Candidate>();
  const evaluateTable = (
    expression: Expression,
  ): { key: string; values: number[]; index: string } | null => {
    if (
      (expression.kind !== "binary" && expression.kind !== "conditional") ||
      weighExpression(expression) <= MINIMUM_TABLEIZED_WEIGHT
    )
      return null;
    const tableAnalysis = analyseTable(expression);
    if (
      !tableAnalysis.isValid ||
      tableAnalysis.index === undefined ||
      tableAnalysis.tables.size === 0
    )
      return null;
    const length = Math.min(
      ...[...tableAnalysis.tables].flatMap((name) => {
        const array = facts.arrays.get(name);
        return array ? [array.values.length] : [];
      }),
    );
    const values: number[] = [];
    for (let index = 0; index < length; index++) {
      const value = evaluateWithEnvironment(
        expression,
        new Map([[tableAnalysis.index, index]]),
        facts,
      );
      if (value === undefined) return null;
      values.push(value);
    }
    return {
      key: `${tableAnalysis.index}:${values.join(",")}`,
      values,
      index: tableAnalysis.index,
    };
  };
  mapTopLevels(topLevels, (expression) =>
    mapExpressionTree(expression, (node) => {
      const found = evaluateTable(node);
      if (found) {
        const entry: Candidate = candidates.get(found.key) ?? {
          values: found.values,
          index: found.index,
          uses: 0,
          saving: 0,
          reads: new Map(),
        };
        entry.uses++;
        forEachTableRead(node, (name) => entry.reads.set(name, (entry.reads.get(name) ?? 0) + 1));
        let calls = 0;
        visitExpression(node, {
          call: (name) => {
            if (facts.functions.has(name)) calls++;
          },
        });
        entry.saving = weighExpression(node) + TABLE_CALL_SAVING * calls - TABLE_CALL_OVERHEAD;
        candidates.set(found.key, entry);
      }
      return node;
    }),
  );
  const tableNames = new Map<string, string>();
  const added: TopLevel[] = [];
  const allReads = new Map<string, number>();
  for (const topLevel of topLevels) {
    if (isUserTopLevel(topLevel))
      forEachExpression(topLevel.body, (expression) =>
        forEachTableRead(expression, (name) => allReads.set(name, (allReads.get(name) ?? 0) + 1)),
      );
    if (topLevel.kind === "define")
      forEachTableRead(topLevel.value, (name) => allReads.set(name, Infinity));
  }
  for (const [key, entry] of candidates) {
    const freed = [...entry.reads]
      .filter(([name, count]) => count === allReads.get(name))
      .reduce(
        (total, [name]) =>
          total + (facts.arrays.get(name)?.values.length ?? 0) + TABLE_DECLARATION_COST,
        0,
      );
    const netSaving = entry.uses * entry.saving + freed;
    const existing = [...facts.arrays].find(
      ([, array]) =>
        array.values.length === entry.values.length &&
        array.values.every((value, index) => value === entry.values[index]),
    );
    if (existing) {
      if (netSaving > 0) tableNames.set(key, existing[0]);
      continue;
    }
    if (
      netSaving <= entry.values.length + TABLE_DECLARATION_COST ||
      (entry.saving < MINIMUM_TABLE_SAVING && !freed)
    )
      continue;
    let name = `${TABLE_NAME_PREFIX}${tableNames.size + 1}`;
    while (taken.has(name)) name += COLLISION_SUFFIX;
    taken.add(name);
    tableNames.set(key, name);
    const values = entry.values;
    added.push({
      kind: "const",
      type: getSmallestType(values),
      deprecatedType: null,
      name,
      dimensions: 1,
      value: values.map((value) => createNumber(value)),
      isSizeGiven: false,
      ...NO_POSITION,
    });
  }
  if (!tableNames.size) return topLevels;
  const output = mapTopLevels(topLevels, (expression) =>
    mapOuter(expression, (node) => {
      const found = evaluateTable(node);
      const name = found ? tableNames.get(found.key) : undefined;
      return found && name
        ? { kind: "index", name, index: [createIdentifier(found.index)], ...NO_POSITION }
        : undefined;
    }),
  );
  const firstCode = output.findIndex((topLevel) => isUserTopLevel(topLevel));
  return [...output.slice(0, firstCode), ...added, ...output.slice(firstCode)];
}
