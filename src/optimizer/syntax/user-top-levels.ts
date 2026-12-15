import { forEachExpression, mapStatement } from "../../gpc/traverse.ts";
import type { ConstantValue, Expression, Statement, TopLevel } from "../../gpc/ast.ts";

export type UserTopLevel = Extract<TopLevel, { body: Statement[] }>;
export type FunctionTopLevel = Extract<TopLevel, { kind: "function" }>;

export const COLLISION_SUFFIX = "_";

export const isUserTopLevel = (topLevel: TopLevel): topLevel is UserTopLevel =>
  topLevel.kind === "function" ||
  topLevel.kind === "main" ||
  topLevel.kind === "init" ||
  topLevel.kind === "combo";

export function mapUserBodies(
  topLevels: TopLevel[],
  mapBody: (body: Statement[], topLevel: UserTopLevel) => Statement[],
): TopLevel[] {
  return topLevels.map((topLevel): TopLevel =>
    isUserTopLevel(topLevel) ? { ...topLevel, body: mapBody(topLevel.body, topLevel) } : topLevel,
  );
}

export function mapTopLevels(
  topLevels: TopLevel[],
  mapExpression: (expression: Expression) => Expression,
  mapCondition: (expression: Expression) => Expression = mapExpression,
): TopLevel[] {
  const mapConstantValue = (value: ConstantValue): ConstantValue =>
    Array.isArray(value) ? value.map(mapConstantValue) : mapExpression(value);
  return topLevels.map((topLevel): TopLevel => {
    if (isUserTopLevel(topLevel))
      return {
        ...topLevel,
        body: topLevel.body.map((statement) =>
          mapStatement(statement, { mapExpression, mapCondition }),
        ),
      };
    if (topLevel.kind === "define") return { ...topLevel, value: mapExpression(topLevel.value) };
    if (topLevel.kind === "const") return { ...topLevel, value: mapConstantValue(topLevel.value) };
    if (topLevel.kind === "variable")
      return {
        ...topLevel,
        declaration: {
          ...topLevel.declaration,
          items: topLevel.declaration.items.map((item) => ({
            ...item,
            size: item.size ? mapExpression(item.size) : null,
            initializer: item.initializer ? mapExpression(item.initializer) : null,
          })),
        },
      };
    return topLevel;
  });
}

export function listUserExpressions(
  topLevels: TopLevel[],
  visit: (expression: Expression) => void,
): void {
  for (const topLevel of topLevels)
    if (isUserTopLevel(topLevel)) forEachExpression(topLevel.body, visit);
}
