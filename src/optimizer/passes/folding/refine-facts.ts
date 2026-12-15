import type { ExpressionUse } from "../../folding/fold.ts";
import { mapUserBodies } from "../../syntax/user-top-levels.ts";
import {
  collectCalleeSets,
  collectStatementWrites,
  collectWrites,
} from "../../analysis/reads-and-writes.ts";
import { foldExpression } from "../../folding/fold.ts";
import { mapExpressionTree } from "../../../gpc/traverse.ts";
import { INVERSE_OPERATORS } from "../../expression/operators.ts";
import { createNumber, isNumber } from "../../syntax/create-nodes.ts";
import type { Facts, FoldingFacts } from "../../analysis/facts.ts";
import type { Expression, Statement, TopLevel } from "../../../gpc/ast.ts";

interface ValueFact {
  low: number;
  high: number;
  excludedValues: Set<number>;
}

type FactEnvironment = Map<string, ValueFact>;

type Assumption = "holds" | "fails";

const negateAssumption = (assumption: Assumption): Assumption =>
  assumption === "holds" ? "fails" : "holds";

const UNBOUNDED_FACT: ValueFact = { low: -Infinity, high: Infinity, excludedValues: new Set() };

const MIRRORED_OPERATORS: ReadonlyMap<string, string> = new Map([
  ["<", ">"],
  [">", "<"],
  ["<=", ">="],
  [">=", "<="],
  ["==", "=="],
  ["!=", "!="],
]);

export function refineFacts(
  topLevels: TopLevel[],
  facts: FoldingFacts & Pick<Facts, "functionReads" | "functionWrites">,
): TopLevel[] {
  const isVariable = (expression: Expression): expression is Expression & { kind: "identifier" } =>
    expression.kind === "identifier" &&
    (facts.scalars.has(expression.name) || !facts.defines.has(expression.name)) &&
    !facts.arrays.has(expression.name) &&
    !facts.arraySizes.has(expression.name) &&
    !facts.functions.has(expression.name);
  const getRelation = (
    expression: Expression,
  ): { name: string; operator: string; value: number } | null => {
    const turned =
      expression.kind === "binary" ? MIRRORED_OPERATORS.get(expression.operator) : undefined;
    if (expression.kind === "binary" && turned) {
      if (isVariable(expression.left) && isNumber(expression.right))
        return {
          name: expression.left.name,
          operator: expression.operator,
          value: expression.right.value,
        };
      if (isVariable(expression.right) && isNumber(expression.left))
        return { name: expression.right.name, operator: turned, value: expression.left.value };
    }
    return null;
  };
  const decideRelation = (
    fact: ValueFact | undefined,
    operator: string,
    constant: number,
  ): boolean | undefined => {
    if (!fact) return undefined;
    switch (operator) {
      case "==":
        return fact.low === fact.high && fact.low === constant
          ? true
          : constant < fact.low || constant > fact.high || fact.excludedValues.has(constant)
            ? false
            : undefined;
      case "!=":
        return fact.low === fact.high && fact.low === constant
          ? false
          : constant < fact.low || constant > fact.high || fact.excludedValues.has(constant)
            ? true
            : undefined;
      case "<":
        return fact.high < constant ? true : fact.low >= constant ? false : undefined;
      case "<=":
        return fact.high <= constant ? true : fact.low > constant ? false : undefined;
      case ">":
        return fact.low > constant ? true : fact.high <= constant ? false : undefined;
      case ">=":
        return fact.low >= constant ? true : fact.high < constant ? false : undefined;
    }
    return undefined;
  };
  const narrowFact = (
    environment: FactEnvironment,
    name: string,
    operator: string,
    constant: number,
  ): FactEnvironment => {
    const before = environment.get(name) ?? UNBOUNDED_FACT;
    const fact: ValueFact = {
      low: before.low,
      high: before.high,
      excludedValues: new Set(before.excludedValues),
    };
    if (operator === "==") {
      fact.low = Math.max(fact.low, constant);
      fact.high = Math.min(fact.high, constant);
    } else if (operator === "!=") {
      if (constant === fact.low) fact.low++;
      else if (constant === fact.high) fact.high--;
      else fact.excludedValues.add(constant);
    } else if (operator === "<") fact.high = Math.min(fact.high, constant - 1);
    else if (operator === "<=") fact.high = Math.min(fact.high, constant);
    else if (operator === ">") fact.low = Math.max(fact.low, constant + 1);
    else fact.low = Math.max(fact.low, constant);
    while (fact.excludedValues.has(fact.low)) {
      fact.excludedValues.delete(fact.low);
      fact.low++;
    }
    while (fact.excludedValues.has(fact.high)) {
      fact.excludedValues.delete(fact.high);
      fact.high--;
    }
    const next = new Map(environment);
    next.set(name, fact);
    return next;
  };
  const assumeCondition = (
    environment: FactEnvironment,
    condition: Expression,
    assumption: Assumption,
  ): FactEnvironment => {
    if (condition.kind === "unary" && condition.operator === "!")
      return assumeCondition(environment, condition.expression, negateAssumption(assumption));
    if (condition.kind === "binary" && condition.operator === "&&" && assumption === "holds")
      return assumeCondition(
        assumeCondition(environment, condition.left, "holds"),
        condition.right,
        "holds",
      );
    if (condition.kind === "binary" && condition.operator === "||" && assumption === "fails")
      return assumeCondition(
        assumeCondition(environment, condition.left, "fails"),
        condition.right,
        "fails",
      );
    if (isVariable(condition))
      return narrowFact(environment, condition.name, assumption === "holds" ? "!=" : "==", 0);
    const found = getRelation(condition);
    const operator =
      found && assumption === "fails" ? INVERSE_OPERATORS.get(found.operator) : found?.operator;
    return found && operator !== undefined
      ? narrowFact(environment, found.name, operator, found.value)
      : environment;
  };
  const withoutNames = (environment: FactEnvironment, names: Iterable<string>): FactEnvironment => {
    const next = new Map(environment);
    for (const name of names) next.delete(name);
    return next;
  };
  const processExpression = (
    expression: Expression,
    environment: FactEnvironment,
    use: ExpressionUse,
  ): Expression => {
    if (
      expression.kind === "binary" &&
      (expression.operator === "&&" || expression.operator === "||")
    ) {
      const left = processExpression(expression.left, environment, "condition");
      const right = processExpression(
        expression.right,
        assumeCondition(environment, left, expression.operator === "&&" ? "holds" : "fails"),
        "condition",
      );
      return foldExpression({ ...expression, left, right }, facts, use);
    }
    if (expression.kind === "conditional") {
      const condition = processExpression(expression.condition, environment, "condition");
      return foldExpression(
        {
          ...expression,
          condition,
          whenTrue: processExpression(
            expression.whenTrue,
            assumeCondition(environment, condition, "holds"),
            "value",
          ),
          whenFalse: processExpression(
            expression.whenFalse,
            assumeCondition(environment, condition, "fails"),
            "value",
          ),
        },
        facts,
        use,
      );
    }
    const writes = new Set(collectWrites(expression));
    collectCalleeSets(expression, facts).writes.forEach((name) => writes.add(name));
    const usable = writes.size ? withoutNames(environment, writes) : environment;
    const rewritten = mapExpressionTree(expression, (node) => {
      if (isVariable(node)) {
        const fact = usable.get(node.name);
        if (fact && fact.low === fact.high) return createNumber(fact.low);
        return node;
      }
      const found = getRelation(node);
      if (found) {
        const verdict = decideRelation(usable.get(found.name), found.operator, found.value);
        if (verdict !== undefined) return createNumber(verdict ? 1 : 0);
      }
      return node;
    });
    return foldExpression(rewritten, facts, use);
  };
  const isTerminal = (statement: Statement): boolean => {
    const last = statement.kind === "block" ? statement.body[statement.body.length - 1] : statement;
    return (
      !!last &&
      (last.kind === "return" ||
        last.kind === "break" ||
        last.kind === "continue" ||
        (last.kind === "if" &&
          !!last.otherwise &&
          isTerminal(last.then) &&
          isTerminal(last.otherwise)))
    );
  };
  const forgetWrites = (
    environment: FactEnvironment,
    writes: { names: Set<string>; hasBarrierCall: boolean },
  ): FactEnvironment =>
    writes.hasBarrierCall ? new Map() : withoutNames(environment, writes.names);
  const processList = (statements: Statement[], environment: FactEnvironment): Statement[] => {
    const output: Statement[] = [];
    let current = environment;
    for (const statement of statements) {
      const [rewritten, next] = processStatement(statement, current);
      output.push(rewritten);
      current = next;
    }
    return output;
  };
  const processIf = (
    statement: Extract<Statement, { kind: "if" }>,
    environment: FactEnvironment,
  ): [Statement, FactEnvironment] => {
    const condition = processExpression(statement.condition, environment, "condition");
    const thenEnvironment = assumeCondition(environment, condition, "holds"),
      elseEnvironment = assumeCondition(environment, condition, "fails");
    const thenStatement = processStatement(statement.then, thenEnvironment)[0];
    const elseStatement = statement.otherwise
      ? processStatement(statement.otherwise, elseEnvironment)[0]
      : null;
    const { names, hasBarrierCall } = collectStatementWrites(
      { ...statement, condition: createNumber(1) },
      facts,
    );
    const conditionWrites = collectWrites(statement.condition);
    let after = withoutNames(environment, [...names, ...conditionWrites]);
    if (
      !hasBarrierCall &&
      isTerminal(statement.then) &&
      !(statement.otherwise && isTerminal(statement.otherwise))
    )
      after = withoutNames(elseEnvironment, [
        ...(statement.otherwise ? collectStatementWrites(statement.otherwise, facts).names : []),
        ...conditionWrites,
      ]);
    else if (
      !hasBarrierCall &&
      statement.otherwise &&
      isTerminal(statement.otherwise) &&
      !isTerminal(statement.then)
    )
      after = withoutNames(thenEnvironment, [
        ...collectStatementWrites(statement.then, facts).names,
        ...conditionWrites,
      ]);
    return [
      { ...statement, condition, then: thenStatement, otherwise: elseStatement },
      hasBarrierCall ? new Map() : after,
    ];
  };
  const processStatement = (
    statement: Statement,
    environment: FactEnvironment,
  ): [Statement, FactEnvironment] => {
    switch (statement.kind) {
      case "expression": {
        const expression = processExpression(statement.expression, environment, "value");
        return [
          { ...statement, expression },
          forgetWrites(environment, collectStatementWrites(statement, facts)),
        ];
      }
      case "block":
        return [
          { ...statement, body: processList(statement.body, environment) },
          withoutNames(environment, collectStatementWrites(statement, facts).names),
        ];
      case "if":
        return processIf(statement, environment);
      case "while":
      case "do":
      case "for": {
        const inside = forgetWrites(environment, collectStatementWrites(statement, facts));
        return [{ ...statement, body: processStatement(statement.body, inside)[0] }, inside];
      }
      case "switch": {
        const inside = forgetWrites(environment, collectStatementWrites(statement, facts));
        return [
          {
            ...statement,
            cases: statement.cases.map((switchCase) => ({
              ...switchCase,
              body: processList(switchCase.body, inside),
            })),
          },
          inside,
        ];
      }
      case "return":
        return [
          {
            ...statement,
            value: statement.value
              ? processExpression(statement.value, environment, "value")
              : null,
          },
          environment,
        ];
      case "break":
      case "continue":
      case "declaration":
      case "empty":
        return [statement, environment];
      default: {
        const unreachable: never = statement;
        return unreachable;
      }
    }
  };
  return mapUserBodies(topLevels, (body) => processList(body, new Map()));
}
