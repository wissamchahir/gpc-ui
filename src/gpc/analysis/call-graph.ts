import { ANALYSIS_CODES } from "./codes.ts";
import { collectReachable } from "./collect-reachable.ts";
import type { Reporter } from "./report.ts";
import type { Symbols } from "./symbols.ts";

const FUNCTION_PREFIX = "f:";
const COMBO_PREFIX = "c:";
const CALL_PREFIX = "call:";
const MAIN_OWNER = "main";
const INIT_OWNER = "init";

export const getFunctionOwner = (name: string): string => FUNCTION_PREFIX + name;
export const getComboOwner = (name: string): string => COMBO_PREFIX + name;
export const getComboCallEdge = (name: string): string => CALL_PREFIX + name;
const isCallEdge = (edge: string): boolean => edge.startsWith(CALL_PREFIX);
const readCallEdge = (edge: string): string => getComboOwner(edge.slice(CALL_PREFIX.length));

export type CallGraph = ReturnType<typeof createCallGraph>;

export function createCallGraph() {
  const edges = new Map<string, Set<string>>();

  const addEdge = (source: string, target: string): void => {
    const targets = edges.get(source);
    if (targets) targets.add(target);
    else edges.set(source, new Set([target]));
  };

  return { addEdge, edges };
}

export function checkCallGraph(
  { edges }: CallGraph,
  { functions, combos }: Symbols,
  { reportError, reportWarning }: Reporter,
): void {
  const reached = collectReachable([MAIN_OWNER, INIT_OWNER], (owner) =>
    [...(edges.get(owner) ?? [])].filter((target) => !isCallEdge(target)),
  );
  for (const [name, functionEntry] of functions)
    if (!reached.has(getFunctionOwner(name)))
      reportWarning(
        ANALYSIS_CODES.unusedFunction,
        `Function '${name}' is never called and has been removed`,
        functionEntry.node,
      );
  for (const [name, comboEntry] of combos)
    if (!reached.has(getComboOwner(name)))
      reportWarning(
        ANALYSIS_CODES.unusedCombo,
        `${comboEntry.node.isFast ? "Fcombo" : "Combo"} '${name}' is never run and has been removed`,
        comboEntry.node,
      );

  const canReach = (from: string, target: string, prefix: string): boolean => {
    const seen = new Set<string>();
    const pending = [...(edges.get(from) ?? [])].filter((edge) => edge.startsWith(prefix));
    for (let current = pending.pop(); current !== undefined; current = pending.pop()) {
      if (current === target) return true;
      if (seen.has(current)) continue;
      seen.add(current);
      for (const edge of edges.get(current) ?? []) if (edge.startsWith(prefix)) pending.push(edge);
    }
    return false;
  };
  const listCalledCombos = (from: string): string[] =>
    [...(edges.get(from) ?? [])].filter(isCallEdge).map(readCallEdge);
  const hasCircularCall = (name: string): boolean => {
    const seen = new Set<string>();
    const pending = listCalledCombos(getComboOwner(name));
    for (let current = pending.pop(); current !== undefined; current = pending.pop()) {
      if (current === getComboOwner(name)) return true;
      if (seen.has(current)) continue;
      seen.add(current);
      pending.push(...listCalledCombos(current));
    }
    return false;
  };
  for (const [name, functionEntry] of functions)
    if (canReach(getFunctionOwner(name), getFunctionOwner(name), FUNCTION_PREFIX))
      reportWarning(
        ANALYSIS_CODES.recursiveFunction,
        `Recursive function call detected: ${name}. Cannot statically determine max stack usage.`,
        functionEntry.node,
      );
  for (const [name, comboEntry] of combos) {
    if (edges.get(getComboOwner(name))?.has(getComboCallEdge(name)))
      reportError(
        ANALYSIS_CODES.recursiveCombo,
        `Combo '${name}' cannot call itself. Recursive combo calls are not allowed.`,
        comboEntry.node,
      );
    else if (hasCircularCall(name))
      reportError(
        ANALYSIS_CODES.mutuallyRecursiveCombos,
        `Combo '${name}' is part of a circular call chain. Mutual recursion between combos is not allowed.`,
        comboEntry.node,
      );
  }
}
