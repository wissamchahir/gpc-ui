import { mapTopLevels } from "../../syntax/user-top-levels.ts";
import { foldExpression } from "../../folding/fold.ts";
import type { FoldingFacts } from "../../analysis/facts.ts";
import type { TopLevel } from "../../../gpc/ast.ts";

export function foldAll(topLevels: TopLevel[], facts: FoldingFacts): TopLevel[] {
  return mapTopLevels(
    topLevels,
    (expression) => foldExpression(expression, facts),
    (expression) => foldExpression(expression, facts, "condition"),
  );
}
