import { isNumber } from "../syntax/create-nodes.ts";
import type { Expression, Statement } from "../../gpc/ast.ts";

export function getCountingLoop(
  statement: Statement & { kind: "for" },
): { name: string; start: number } | undefined {
  const [initializer] = statement.initializers,
    [step] = statement.step;
  if (statement.initializers.length !== 1 || statement.step.length !== 1 || !initializer || !step)
    return undefined;
  if (
    initializer.kind !== "assign" ||
    initializer.operator !== "=" ||
    initializer.target.kind !== "identifier" ||
    !isNumber(initializer.value)
  )
    return undefined;
  if (
    step.kind !== "update" ||
    step.operator !== "++" ||
    step.target.kind !== "identifier" ||
    step.target.name !== initializer.target.name
  )
    return undefined;
  return { name: initializer.target.name, start: initializer.value.value };
}

export function collectBounds(condition: Expression, name: string): number[] | undefined {
  if (condition.kind === "binary" && condition.operator === "&&") {
    const leftBounds = collectBounds(condition.left, name),
      rightBounds = collectBounds(condition.right, name);
    return leftBounds && rightBounds ? [...leftBounds, ...rightBounds] : undefined;
  }
  if (
    condition.kind === "binary" &&
    (condition.operator === "<" || condition.operator === "<=") &&
    condition.left.kind === "identifier" &&
    condition.left.name === name &&
    isNumber(condition.right)
  )
    return [condition.operator === "<" ? condition.right.value : condition.right.value + 1];
  return undefined;
}
