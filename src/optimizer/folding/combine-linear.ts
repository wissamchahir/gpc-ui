import { getShape } from "../expression/shape.ts";
import type { Facts } from "../analysis/facts.ts";
import { isNumber, createNumber, createBinary } from "../syntax/create-nodes.ts";
import { isAdditiveOperator } from "../expression/operators.ts";
import { isEffectFree } from "../analysis/purity.ts";
import type { Expression } from "../../gpc/ast.ts";

export function combineLinear(
  expression: Expression,
  facts: Pick<Facts, "functions" | "pureFunctions">,
): Expression | undefined {
  const terms = new Map<string, { term: Expression; times: number }>();
  let constant = 0;
  let isPureSum = true;
  const addTerm = (node: Expression, times: number): void => {
    if (isNumber(node)) {
      constant = (constant + Math.imul(node.value, times)) | 0;
      return;
    }
    if (node.kind === "binary" && isAdditiveOperator(node.operator)) {
      addTerm(node.left, times);
      addTerm(node.right, node.operator === "+" ? times : -times);
      return;
    }
    if (node.kind === "binary" && node.operator === "*" && isNumber(node.right)) {
      addTerm(node.left, Math.imul(times, node.right.value));
      return;
    }
    if (node.kind === "binary" && node.operator === "*" && isNumber(node.left)) {
      addTerm(node.right, Math.imul(times, node.left.value));
      return;
    }
    if (!isEffectFree(node, facts)) isPureSum = false;
    const key = getShape(node);
    const entry = terms.get(key);
    if (entry) entry.times = (entry.times + times) | 0;
    else terms.set(key, { term: node, times });
  };
  addTerm(expression, 1);
  if (!isPureSum) return undefined;
  const scaleTerm = (term: Expression, times: number): Expression =>
    times === 1 ? term : createBinary("*", term, createNumber(times));
  let result: Expression | undefined;
  for (const { term, times } of terms.values()) {
    if (times > 0)
      result = result ? createBinary("+", result, scaleTerm(term, times)) : scaleTerm(term, times);
  }
  if (!result && constant) {
    result = createNumber(constant);
    constant = 0;
  }
  for (const { term, times } of terms.values()) {
    if (times < 0) result = createBinary("-", result ?? createNumber(0), scaleTerm(term, -times));
  }
  if (!result) return createNumber(constant);
  if (constant > 0) return createBinary("+", result, createNumber(constant));
  if (constant < 0) return createBinary("-", result, createNumber(-constant));
  return result;
}
