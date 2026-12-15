import { getSingleIndex } from "../../folding/fold.ts";
import { forEachExpression, mapChildStatements, mapStatement } from "../../../gpc/traverse.ts";
import { visitExpression } from "../../analysis/visit-expression.ts";
import {
  createBinary,
  createIdentifier,
  createNumber,
  NO_POSITION,
} from "../../syntax/create-nodes.ts";
import { substituteParameters } from "../../calls/arguments.ts";
import type { Facts } from "../../analysis/facts.ts";
import { isCloneAllowed } from "../../pipeline/options.ts";
import type { CloneChoice, PassReport } from "../../pipeline/options.ts";
import type { Expression, Statement, TopLevel } from "../../../gpc/ast.ts";

const MAXIMUM_SPLIT_VALUES = 3;
const MINIMUM_TABLE_TO_CHOSEN_RATIO = 2;

const getSplitKey = (name: string) => `split ${name}`;

export function splitTableTests(
  topLevels: TopLevel[],
  facts: Pick<Facts, "arrays">,
  allowed: CloneChoice,
  report?: PassReport,
): TopLevel[] {
  return topLevels.map((topLevel) => {
    if (topLevel.kind !== "function" || !isCloneAllowed(allowed, getSplitKey(topLevel.name)))
      return topLevel;
    const parameters = new Set(topLevel.parameters.map((parameter) => parameter.name));
    let hasSplit = false;
    const visit = (original: Statement): Statement => {
      const statement = mapChildStatements(original, visit, (list) => list.map(visit));
      if (statement.kind !== "if") return statement;
      const { then, otherwise } = statement;
      const condition = statement.condition;
      const sole = condition.kind === "index" ? getSingleIndex(condition) : undefined;
      const table =
        condition.kind === "index" && sole?.kind === "identifier" && parameters.has(sole.name)
          ? facts.arrays.get(condition.name)
          : undefined;
      if (!table || condition.kind !== "index" || sole?.kind !== "identifier")
        return { ...statement, then, otherwise };
      const indexName = sole.name;
      const chosen = table.values.flatMap((value, position) => (value ? [position] : []));
      let isWritten = false;
      forEachExpression([then], (expression) =>
        visitExpression(expression, {
          write: (name) => {
            if (name === indexName) isWritten = true;
          },
        }),
      );
      if (
        isWritten ||
        chosen.length === 0 ||
        chosen.length > MAXIMUM_SPLIT_VALUES ||
        chosen.length * MINIMUM_TABLE_TO_CHOSEN_RATIO >= table.values.length
      )
        return { ...statement, then, otherwise };
      hasSplit = true;
      const chain = [...chosen].reverse().reduce<Statement | null>((rest, position): Statement => {
        const known = new Map<string, Expression>([[indexName, createNumber(position)]]);
        return {
          kind: "if",
          condition: createBinary("==", createIdentifier(indexName), createNumber(position)),
          then: mapStatement(then, {
            mapExpression: (expression) => substituteParameters(expression, known),
          }),
          otherwise: rest,
          ...NO_POSITION,
        };
      }, otherwise);
      return chain ?? { ...statement, then, otherwise };
    };
    const body = topLevel.body.map(visit);
    if (!hasSplit) return topLevel;
    report?.cloned?.add(getSplitKey(topLevel.name));
    return { ...topLevel, body };
  });
}
