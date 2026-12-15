import { mapUserBodies } from "../../syntax/user-top-levels.ts";
import { isDroppable } from "../../analysis/reads-and-writes.ts";
import { getShape } from "../../expression/shape.ts";
import { foldExpression } from "../../folding/fold.ts";
import { isPure } from "../../analysis/purity.ts";
import { listStatements, mapChildStatements } from "../../../gpc/traverse.ts";
import { NO_POSITION } from "../../syntax/create-nodes.ts";
import type { FoldingFacts } from "../../analysis/facts.ts";
import type { Expression, Statement, TopLevel } from "../../../gpc/ast.ts";

const MAXIMUM_DIFFERING_ARGUMENTS = 2;

type CallExpression = Expression & { kind: "call" };

function getOnlyCall(statement: Statement): CallExpression | undefined {
  const body = listStatements(statement);
  const [only] = body;
  return body.length === 1 && only?.kind === "expression" && only.expression.kind === "call"
    ? only.expression
    : undefined;
}

function mergeCalls(
  condition: Expression,
  left: CallExpression,
  right: CallExpression,
  facts: FoldingFacts,
): Statement | undefined {
  if (
    left.name !== right.name ||
    left.argumentList.length !== right.argumentList.length ||
    !isPure(condition, facts)
  )
    return undefined;
  const differences = left.argumentList.map(
    (argument, position) => getShape(argument) !== getShape(right.argumentList[position]),
  );
  const differingCount = differences.filter(Boolean).length;
  const isMergeable =
    differingCount >= 1 &&
    differingCount <= MAXIMUM_DIFFERING_ARGUMENTS &&
    left.argumentList.every((argument, position) => {
      const other = right.argumentList[position];
      return (
        !differences[position] ||
        (isDroppable(argument, facts) && other && isDroppable(other, facts))
      );
    });
  if (!isMergeable) return undefined;
  const argumentList = left.argumentList.map((argument, position): Expression => {
    const other = right.argumentList[position];
    return differences[position] && other
      ? {
          kind: "conditional",
          condition,
          whenTrue: argument,
          whenFalse: other,
          ...NO_POSITION,
        }
      : argument;
  });
  return {
    kind: "expression",
    expression: foldExpression({ ...left, argumentList }, facts),
    ...NO_POSITION,
  };
}

function mergeStatement(statement: Statement, facts: FoldingFacts): Statement {
  const mergeChild = (child: Statement) => mergeStatement(child, facts);
  const mapped = mapChildStatements(statement, mergeChild, (list) => list.map(mergeChild));
  if (mapped.kind !== "if") return mapped;
  const left = getOnlyCall(mapped.then);
  const right = mapped.otherwise ? getOnlyCall(mapped.otherwise) : undefined;
  const merged = left && right ? mergeCalls(mapped.condition, left, right, facts) : undefined;
  return merged ?? mapped;
}

export function mergeBranchCalls(topLevels: TopLevel[], facts: FoldingFacts): TopLevel[] {
  return mapUserBodies(topLevels, (body) =>
    body.map((statement) => mergeStatement(statement, facts)),
  );
}
