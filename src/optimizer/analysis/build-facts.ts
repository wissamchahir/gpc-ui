import { isUserTopLevel } from "../syntax/user-top-levels.ts";
import { foldExpression } from "../folding/fold.ts";
import { computeRange } from "./range.ts";
import { forEachExpression } from "../../gpc/traverse.ts";
import { visitExpression } from "./visit-expression.ts";
import { evaluateConstant } from "../folding/constants.ts";
import { PURE_BUILTINS } from "./builtins.ts";
import { isNumber } from "../syntax/create-nodes.ts";
import { isNumericTableType } from "../syntax/numeric-tables.ts";
import type { Facts, ValueRange, ValueSets } from "./facts.ts";
import type { Expression, TopLevel } from "../../gpc/ast.ts";

const MAXIMUM_VALUE_SET_SIZE = 16;

const MAXIMUM_RANGE_ROUNDS = 80;

type Declarations = Omit<Facts, "valueSets" | "ranges">;

interface DirectEffects {
  readonly writes: Set<string>;
  readonly reads: Set<string>;
  readonly calls: Set<string>;
}

function collectDeclarations(topLevels: TopLevel[], facts: Declarations): void {
  for (const topLevel of topLevels) {
    if (topLevel.kind === "function") facts.functions.set(topLevel.name, topLevel);
    if (topLevel.kind === "variable")
      for (const item of topLevel.declaration.items) {
        if (facts.pinned.has(item.name)) continue;
        if (item.isArray)
          facts.arraySizes.set(item.name, item.size && isNumber(item.size) ? item.size.value : -1);
        else
          facts.scalars.set(
            item.name,
            item.initializer && isNumber(item.initializer) ? item.initializer.value : 0,
          );
      }
  }
}

function collectDirectEffects(facts: Declarations): Map<string, DirectEffects> {
  const direct = new Map<string, DirectEffects>();
  for (const [name, callee] of facts.functions) {
    const entry = { writes: new Set<string>(), reads: new Set<string>(), calls: new Set<string>() };
    forEachExpression(callee.body, (expression) =>
      visitExpression(expression, {
        read: (variableName) => entry.reads.add(variableName),
        write: (variableName) => entry.writes.add(variableName),
        call: (variableName) => entry.calls.add(variableName),
      }),
    );
    direct.set(name, entry);
    facts.functionWrites.set(name, new Set(entry.writes));
    facts.functionReads.set(name, new Set(entry.reads));
  }
  return direct;
}

function computePurity(facts: Declarations, direct: Map<string, DirectEffects>): void {
  for (const [name, entry] of direct) {
    if (
      entry.writes.size === 0 &&
      ![...entry.calls].some((callee) => !facts.functions.has(callee) && !PURE_BUILTINS.has(callee))
    )
      facts.pureFunctions.add(name);
  }
  for (let shouldRepeat = true; shouldRepeat;) {
    shouldRepeat = false;
    for (const name of facts.pureFunctions) {
      if (
        [...(direct.get(name)?.calls ?? [])].some(
          (callee) => facts.functions.has(callee) && !facts.pureFunctions.has(callee),
        )
      ) {
        facts.pureFunctions.delete(name);
        shouldRepeat = true;
      }
    }
  }
}

function propagateCallEffects(facts: Declarations, direct: Map<string, DirectEffects>): void {
  for (let shouldRepeat = true; shouldRepeat;) {
    shouldRepeat = false;
    for (const [name, entry] of direct) {
      const writes = facts.functionWrites.get(name);
      const reads = facts.functionReads.get(name);
      if (!writes || !reads) continue;
      for (const callee of entry.calls) {
        for (const variableName of facts.functionWrites.get(callee) ?? [])
          if (!writes.has(variableName)) {
            writes.add(variableName);
            shouldRepeat = true;
          }
        for (const variableName of facts.functionReads.get(callee) ?? [])
          if (!reads.has(variableName)) {
            reads.add(variableName);
            shouldRepeat = true;
          }
      }
    }
  }
}

function collectEnumDefines(topLevels: TopLevel[], facts: Declarations): void {
  for (const topLevel of topLevels) {
    if (topLevel.kind !== "enum") continue;
    let next = 0;
    for (const member of topLevel.members) {
      const folded = member.value === null ? null : foldExpression(member.value, facts);
      if (folded !== null && !isNumber(folded)) break;
      const position = folded === null ? next : folded.value;
      facts.defines.set(member.name, position);
      next = position + 1;
    }
  }
}

function collectDefines(topLevels: TopLevel[], facts: Declarations): void {
  for (let shouldRepeat = true; shouldRepeat;) {
    shouldRepeat = false;
    for (const topLevel of topLevels) {
      if (topLevel.kind !== "define" || facts.defines.has(topLevel.name)) continue;
      const value = foldExpression(topLevel.value, facts);
      if (isNumber(value)) {
        facts.defines.set(topLevel.name, value.value);
        shouldRepeat = true;
      }
    }
  }
}

function collectArrays(topLevels: TopLevel[], facts: Declarations): void {
  for (const topLevel of topLevels) {
    if (topLevel.kind !== "const" || topLevel.dimensions !== 1 || !Array.isArray(topLevel.value))
      continue;
    if (topLevel.type === "string") {
      if (topLevel.value.length === 1) facts.singleStrings.add(topLevel.name);
      continue;
    }
    if (!isNumericTableType(topLevel.type)) continue;
    const values = topLevel.value.map((item) =>
      Array.isArray(item) ? undefined : evaluateConstant(foldExpression(item, facts), facts),
    );
    const known = values.filter((value) => value !== undefined);
    if (known.length === values.length)
      facts.arrays.set(topLevel.name, { values: known, set: new Set(known) });
  }
}

function intersectRememberedValueSets(
  facts: Declarations,
  valueSets: ValueSets,
  remembered: ValueSets,
): void {
  for (const [name, earlier] of remembered) {
    if (!facts.scalars.has(name)) continue;
    const now = valueSets.get(name);
    valueSets.set(name, now ? new Set([...now].filter((value) => earlier.has(value))) : earlier);
  }
  for (const [name, valueSet] of valueSets)
    if (!remembered.has(name)) remembered.set(name, valueSet);
}

export function buildFacts(
  topLevels: TopLevel[],
  constantVariables = new Map<string, number>(),
  pinned = new Set<string>(),
  remembered?: ValueSets,
): Facts {
  const facts: Declarations = {
    pinned,
    defines: new Map(),
    arrays: new Map(),
    singleStrings: new Set(),
    functions: new Map(),
    scalars: new Map(),
    arraySizes: new Map(),
    constantVariables,
    functionWrites: new Map(),
    functionReads: new Map(),
    pureFunctions: new Set(),
  };
  collectDeclarations(topLevels, facts);
  const direct = collectDirectEffects(facts);
  computePurity(facts, direct);
  propagateCallEffects(facts, direct);
  collectEnumDefines(topLevels, facts);
  collectDefines(topLevels, facts);
  collectArrays(topLevels, facts);
  const stores = new Map<string, (Expression | null)[]>();
  const valueSets = collectValueSets(topLevels, facts, stores);
  const ranges = computeGlobalRanges(stores, { ...facts, valueSets });
  if (remembered) intersectRememberedValueSets(facts, valueSets, remembered);
  return { ...facts, valueSets, ranges };
}

function collectValueSets(
  topLevels: TopLevel[],
  facts: Declarations,
  stores: Map<string, (Expression | null)[]>,
): Map<string, Set<number>> {
  const sets = new Map<string, Set<number> | null>();
  for (const [name, initial] of facts.scalars) sets.set(name, new Set([initial]));
  for (const topLevel of topLevels) {
    if (!isUserTopLevel(topLevel)) continue;
    forEachExpression(topLevel.body, (expression) =>
      visitExpression(expression, {
        write: (name, value, isIndexed) => {
          if (!isIndexed && facts.scalars.has(name)) {
            const values = stores.get(name);
            if (values) values.push(value);
            else stores.set(name, [value]);
          }
          const valueSet = sets.get(name);
          if (!valueSet) return;
          const constant = value
            ? evaluateConstant(foldExpression(value, facts), facts)
            : undefined;
          if (constant !== undefined) valueSet.add(constant);
          else {
            const array =
              value && value.kind === "index" ? facts.arrays.get(value.name) : undefined;
            if (array) array.set.forEach((entry) => valueSet.add(entry));
            else sets.set(name, null);
          }
        },
      }),
    );
  }
  const known = new Map<string, Set<number>>();
  for (const [name, valueSet] of sets)
    if (valueSet && valueSet.size <= MAXIMUM_VALUE_SET_SIZE) known.set(name, valueSet);
  return known;
}

function widenRange(
  [initialLow, initialHigh]: ValueRange,
  values: (Expression | null)[],
  facts: Facts,
): ValueRange {
  let low = initialLow,
    high = initialHigh;
  for (const value of values) {
    const range = value ? computeRange(value, facts) : undefined;
    if (!range) return [-Infinity, Infinity];
    low = Math.min(low, range[0]);
    high = Math.max(high, range[1]);
  }
  return [low, high];
}

function computeGlobalRanges(
  stores: Map<string, (Expression | null)[]>,
  facts: Omit<Facts, "ranges">,
): Map<string, ValueRange> {
  const ranges = new Map<string, ValueRange>();
  for (const [name, initial] of facts.scalars) ranges.set(name, [initial, initial]);
  const unknown = new Set<string>();
  for (const [name, values] of stores) if (values.includes(null)) unknown.add(name);
  for (const name of unknown) ranges.delete(name);
  const scratch: Facts = { ...facts, ranges };
  for (let round = 0; round < MAXIMUM_RANGE_ROUNDS; round++) {
    let hasGrown = false;
    for (const [name, values] of stores) {
      const now = ranges.get(name);
      if (!now) continue;
      const [low, high] = widenRange(now, values, scratch);
      if (low !== now[0] || high !== now[1]) {
        hasGrown = true;
        if (!Number.isFinite(low) && !Number.isFinite(high)) ranges.delete(name);
        else ranges.set(name, [low, high]);
      }
    }
    if (!hasGrown) break;
    if (round === MAXIMUM_RANGE_ROUNDS - 1) return new Map();
  }
  for (const [name, [low, high]] of ranges)
    if (!Number.isFinite(low) || !Number.isFinite(high)) ranges.delete(name);
  return ranges;
}
