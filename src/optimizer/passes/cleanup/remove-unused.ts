import { isUserTopLevel } from "../../syntax/user-top-levels.ts";
import { forEachExpression } from "../../../gpc/traverse.ts";
import { visitExpression } from "../../analysis/visit-expression.ts";
import { createNumber, isNumber } from "../../syntax/create-nodes.ts";
import { dropUnreachable } from "../../calls/reachability.ts";
import type { Facts } from "../../analysis/facts.ts";
import type { ConstantValue, Expression, TopLevel } from "../../../gpc/ast.ts";

function getOwnNames(topLevel: TopLevel): string[] {
  if (topLevel.kind === "define" || topLevel.kind === "const") return [topLevel.name];
  if (topLevel.kind === "variable") return topLevel.declaration.items.map((item) => item.name);
  return [];
}

export function removeUnused(
  topLevels: TopLevel[],
  facts: Pick<Facts, "functions" | "pinned">,
): TopLevel[] {
  const current = dropUnreachable(topLevels, facts).filter(
    (topLevel) =>
      !((topLevel.kind === "main" || topLevel.kind === "init") && topLevel.body.length === 0),
  );
  const references = new Set<string>(facts.pinned);
  const addReferences = (expression: Expression) =>
    visitExpression(expression, {
      read: (name) => references.add(name),
      write: (name) => references.add(name),
      call: (name) => references.add(name),
    });
  const getDefinitionReferences = (topLevel: TopLevel): Expression[] => {
    const output: Expression[] = [];
    const collectConstantValue = (value: ConstantValue) =>
      Array.isArray(value) ? value.forEach(collectConstantValue) : output.push(value);
    if (topLevel.kind === "define") output.push(topLevel.value);
    if (topLevel.kind === "const") collectConstantValue(topLevel.value);
    if (topLevel.kind === "variable")
      topLevel.declaration.items.forEach((item) => {
        if (item.size) output.push(item.size);
        if (item.initializer) output.push(item.initializer);
      });
    return output;
  };
  for (const topLevel of current)
    if (isUserTopLevel(topLevel)) forEachExpression(topLevel.body, addReferences);
  for (const topLevel of current) {
    if (topLevel.kind === "remap") {
      addReferences(topLevel.from);
      addReferences(topLevel.to);
    }
    if (topLevel.kind === "unmap") addReferences(topLevel.target);
    if (topLevel.kind === "data") topLevel.values.forEach(addReferences);
  }
  for (let shouldRepeat = true; shouldRepeat;) {
    shouldRepeat = false;
    for (const topLevel of current) {
      if (!getOwnNames(topLevel).some((name) => references.has(name))) continue;
      const before = references.size;
      getDefinitionReferences(topLevel).forEach(addReferences);
      if (references.size !== before) shouldRepeat = true;
    }
  }
  return current.flatMap((topLevel): TopLevel[] => {
    if (topLevel.kind === "define" || topLevel.kind === "const")
      return references.has(topLevel.name) ? [topLevel] : [];
    if (topLevel.kind === "variable") {
      const items = topLevel.declaration.items.filter((item) => references.has(item.name));
      return items.length ? [{ ...topLevel, declaration: { ...topLevel.declaration, items } }] : [];
    }
    if (topLevel.kind === "enum") {
      let next = 0;
      const values: (number | undefined)[] = topLevel.members.map((member) => {
        const value =
          member.value === null ? next : isNumber(member.value) ? member.value.value : undefined;
        next = (value ?? 0) + 1;
        return value;
      });
      if (values.some((value) => value === undefined))
        return topLevel.members.some((member) => references.has(member.name)) ? [topLevel] : [];
      let implicit = 0;
      const members = topLevel.members.flatMap((member, index) => {
        const value = values[index];
        if (!references.has(member.name) || value === undefined) return [];
        const isExplicit = value !== implicit;
        implicit = value + 1;
        return [{ ...member, value: isExplicit ? createNumber(value) : null }];
      });
      return members.length ? [{ ...topLevel, members }] : [];
    }
    return [topLevel];
  });
}
