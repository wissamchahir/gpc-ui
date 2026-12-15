import type { Expression, Statement } from "./ast.ts";

export function mapExpressionTree(
  expression: Expression,
  mapper: (expression: Expression) => Expression,
): Expression {
  return mapper(mapChildExpressions(expression, (child) => mapExpressionTree(child, mapper)));
}

export function mapOuter(
  expression: Expression,
  mapper: (expression: Expression) => Expression | undefined,
): Expression {
  const replaced = mapper(expression);
  if (replaced) return replaced;
  return mapChildExpressions(expression, (child) => mapOuter(child, mapper));
}

function mapTarget(target: Expression, mapChild: (child: Expression) => Expression): Expression {
  return target.kind === "index" ? { ...target, index: target.index.map(mapChild) } : target;
}

export function mapChildExpressions(
  expression: Expression,
  mapChild: (child: Expression) => Expression,
): Expression {
  switch (expression.kind) {
    case "index":
      return { ...expression, index: expression.index.map(mapChild) };
    case "call":
      return { ...expression, argumentList: expression.argumentList.map(mapChild) };
    case "unary":
      return { ...expression, expression: mapChild(expression.expression) };
    case "update":
      return { ...expression, target: mapTarget(expression.target, mapChild) };
    case "binary":
      return { ...expression, left: mapChild(expression.left), right: mapChild(expression.right) };
    case "conditional":
      return {
        ...expression,
        condition: mapChild(expression.condition),
        whenTrue: mapChild(expression.whenTrue),
        whenFalse: mapChild(expression.whenFalse),
      };
    case "assign":
      return {
        ...expression,
        target: mapTarget(expression.target, mapChild),
        value: mapChild(expression.value),
      };
    case "address":
      return { ...expression, operand: mapChild(expression.operand) };
    case "sizeof":
      return typeof expression.operand === "string"
        ? expression
        : { ...expression, operand: mapChild(expression.operand) };
    case "number":
    case "string":
    case "identifier":
      return expression;
    default: {
      const unreachable: never = expression;
      return unreachable;
    }
  }
}

export function forEachChildExpression(
  expression: Expression,
  visit: (child: Expression) => void,
): void {
  mapChildExpressions(expression, (child) => {
    visit(child);
    return child;
  });
}

interface Mappers {
  mapExpression: (expression: Expression) => Expression;
  mapCondition?: (expression: Expression) => Expression;
}

export function mapStatement(statement: Statement, mappers: Mappers): Statement {
  const mapExpression = mappers.mapExpression;
  const mapCondition = mappers.mapCondition ?? mappers.mapExpression;
  const mapChild = (child: Statement) => mapStatement(child, mappers);
  switch (statement.kind) {
    case "block":
      return { ...statement, body: statement.body.map(mapChild) };
    case "if":
      return {
        ...statement,
        condition: mapCondition(statement.condition),
        then: mapChild(statement.then),
        otherwise: statement.otherwise ? mapChild(statement.otherwise) : null,
      };
    case "while":
    case "do":
      return {
        ...statement,
        condition: mapCondition(statement.condition),
        body: mapChild(statement.body),
      };
    case "for":
      return {
        ...statement,
        initializers: statement.initializers.map(mapExpression),
        condition: statement.condition ? mapCondition(statement.condition) : null,
        step: statement.step.map(mapExpression),
        body: mapChild(statement.body),
      };
    case "switch":
      return {
        ...statement,
        expression: mapExpression(statement.expression),
        cases: statement.cases.map((switchCase) => ({
          ...switchCase,
          value: switchCase.value ? mapExpression(switchCase.value) : null,
          body: switchCase.body.map(mapChild),
        })),
      };
    case "return":
      return { ...statement, value: statement.value ? mapExpression(statement.value) : null };
    case "expression":
      return { ...statement, expression: mapExpression(statement.expression) };
    case "break":
    case "continue":
    case "declaration":
    case "empty":
      return statement;
    default: {
      const unreachable: never = statement;
      return unreachable;
    }
  }
}

export function mapChildStatements(
  statement: Statement,
  mapChild: (child: Statement) => Statement,
  mapList: (list: Statement[]) => Statement[],
): Statement {
  switch (statement.kind) {
    case "block":
      return { ...statement, body: mapList(statement.body) };
    case "if":
      return {
        ...statement,
        then: mapChild(statement.then),
        otherwise: statement.otherwise ? mapChild(statement.otherwise) : null,
      };
    case "while":
    case "do":
    case "for":
      return { ...statement, body: mapChild(statement.body) };
    case "switch":
      return {
        ...statement,
        cases: statement.cases.map((switchCase) => ({
          ...switchCase,
          body: mapList(switchCase.body),
        })),
      };
    case "break":
    case "continue":
    case "return":
    case "expression":
    case "declaration":
    case "empty":
      return statement;
    default: {
      const unreachable: never = statement;
      return unreachable;
    }
  }
}

export function listStatements(statement: Statement | null): Statement[] {
  if (!statement) return [];
  return statement.kind === "block" ? statement.body : [statement];
}

export function forEachStatement(
  statements: Statement[],
  visit: (statement: Statement) => void,
): void {
  for (const statement of statements) {
    visit(statement);
    switch (statement.kind) {
      case "block":
        forEachStatement(statement.body, visit);
        break;
      case "if":
        forEachStatement([statement.then], visit);
        if (statement.otherwise) forEachStatement([statement.otherwise], visit);
        break;
      case "while":
      case "do":
      case "for":
        forEachStatement([statement.body], visit);
        break;
      case "switch":
        for (const switchCase of statement.cases) forEachStatement(switchCase.body, visit);
        break;
      case "break":
      case "continue":
      case "return":
      case "expression":
      case "declaration":
      case "empty":
        break;
      default: {
        const unreachable: never = statement;
        return unreachable;
      }
    }
  }
}

export function listStatementExpressions(statement: Statement): Expression[] {
  switch (statement.kind) {
    case "if":
    case "while":
    case "do":
      return [statement.condition];
    case "for":
      return [
        ...statement.initializers,
        ...(statement.condition ? [statement.condition] : []),
        ...statement.step,
      ];
    case "switch":
      return [
        statement.expression,
        ...statement.cases.flatMap((switchCase) => (switchCase.value ? [switchCase.value] : [])),
      ];
    case "return":
      return statement.value ? [statement.value] : [];
    case "expression":
      return [statement.expression];
    case "block":
    case "break":
    case "continue":
    case "declaration":
    case "empty":
      return [];
    default: {
      const unreachable: never = statement;
      return unreachable;
    }
  }
}

export function hasExpression(
  statement: Statement,
  test: (expression: Expression) => boolean,
): boolean {
  let isFound = false;
  forEachExpression([statement], (expression) => {
    if (test(expression)) isFound = true;
  });
  return isFound;
}

export function forEachExpression(
  statements: Statement[],
  visit: (expression: Expression) => void,
): void {
  forEachStatement(statements, (statement) => listStatementExpressions(statement).forEach(visit));
}
