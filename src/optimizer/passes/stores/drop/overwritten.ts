import { mapUserBodies } from "../../../syntax/user-top-levels.ts";
import {
  collectCalleeSets,
  collectReads,
  collectWrites,
} from "../../../analysis/reads-and-writes.ts";
import { isPure } from "../../../analysis/purity.ts";
import { mapChildStatements } from "../../../../gpc/traverse.ts";
import { isScalarAssignmentExpression } from "../../../syntax/statements.ts";
import type { Facts } from "../../../analysis/facts.ts";
import type { Expression, Statement, TopLevel } from "../../../../gpc/ast.ts";

type RequiredFacts = Pick<
  Facts,
  "functionReads" | "functionWrites" | "functions" | "pureFunctions" | "scalars"
>;

interface Context {
  facts: RequiredFacts;
  firstWrites: Map<string, Set<string>>;
}

function getLeadingExpression(statement: Statement): Expression | undefined {
  if (statement.kind === "expression") return statement.expression;
  return statement.kind === "for" && statement.initializers.length
    ? statement.initializers[0]
    : undefined;
}

function collectFirstWrites(facts: RequiredFacts): Map<string, Set<string>> {
  const firstWrites = new Map<string, Set<string>>();
  for (const [name, callee] of facts.functions) {
    const written = new Set<string>();
    const read = new Set<string>();
    for (const statement of callee.body) {
      const expression = getLeadingExpression(statement);
      if (!expression || !isScalarAssignmentExpression(expression)) break;
      collectReads(expression.value, facts).forEach((variableName) => read.add(variableName));
      if (!read.has(expression.target.name)) written.add(expression.target.name);
      if (statement.kind !== "expression") break;
    }
    firstWrites.set(name, written);
  }
  return firstWrites;
}

function getStore(statement: Statement, facts: RequiredFacts): Expression | undefined {
  if (statement.kind !== "expression") return undefined;
  if (
    statement.expression.kind === "call" &&
    statement.expression.argumentList.length === 0 &&
    facts.functions.get(statement.expression.name)?.body.length === 1
  ) {
    const [only] = facts.functions.get(statement.expression.name)?.body ?? [];
    return only ? getStore(only, facts) : undefined;
  }
  return statement.expression;
}

function isOverwritten(output: Statement[], index: number, context: Context): boolean {
  const { facts, firstWrites } = context;
  const statement = output[index];
  const store = statement ? getStore(statement, facts) : undefined;
  if (
    !store ||
    !isScalarAssignmentExpression(store) ||
    !facts.scalars.has(store.target.name) ||
    !isPure(store.value, facts)
  )
    return false;
  const name = store.target.name;
  for (const later of output.slice(index + 1)) {
    if (later.kind !== "expression") return false;
    const expression = later.expression;
    if (
      expression.kind === "call" &&
      firstWrites.get(expression.name)?.has(name) &&
      !expression.argumentList.some((argument) => collectReads(argument, facts).has(name))
    )
      return true;
    if (
      collectReads(expression, facts).has(name) ||
      collectWrites(expression).has(name) ||
      collectCalleeSets(expression, facts).writes.has(name)
    )
      return false;
  }
  return false;
}

function dropInList(body: Statement[], context: Context): Statement[] {
  const output = body.map((statement) => dropInStatement(statement, context));
  return output.filter((_statement, index) => !isOverwritten(output, index, context));
}

function dropInStatement(statement: Statement, context: Context): Statement {
  return mapChildStatements(
    statement,
    (child) => dropInStatement(child, context),
    (list) => dropInList(list, context),
  );
}

export function dropOverwrittenStores(topLevels: TopLevel[], facts: RequiredFacts): TopLevel[] {
  const context: Context = { facts, firstWrites: collectFirstWrites(facts) };
  return mapUserBodies(topLevels, (body) => dropInList(body, context));
}
