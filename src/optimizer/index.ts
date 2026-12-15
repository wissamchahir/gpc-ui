import { SINGLE_ITERATION } from "./pipeline/options.ts";
import { optimize, rememberingPasses } from "./pipeline/optimize.ts";
import type { CloneChoice, Search } from "./pipeline/optimize.ts";
import { hoistParameterValues } from "./calls/hoist.ts";
import { printProgram } from "./syntax/print.ts";
import { estimateBudget } from "../simulator/budget.ts";
import { parseSourceOrThrow } from "../gpc/analyze-source.ts";
import type { TopLevel } from "../gpc/ast.ts";

export { findDeadCode } from "./checks/find-dead-code.ts";

const VARIABLE_COST = 100;
const ITERATION_STEPS = [2, 4] as const;
const STRIP_ATTEMPTS = [
  { maximumIterations: 1, shouldClone: true },
  { maximumIterations: 4, shouldClone: true },
  { maximumIterations: 1, shouldClone: false },
] as const;

export const computeCost = (text: string) => {
  const budget = estimateBudget(text);
  return budget ? budget.bytecode + VARIABLE_COST * budget.variables : Infinity;
};
interface OptimizationRun {
  readonly source: string;
  readonly maximumIterations: number;
  readonly clone: CloneChoice;
  readonly pinned?: Set<string> | undefined;
  readonly shouldInvert?: boolean | undefined;
  readonly force?: Set<string> | undefined;
}

const runStrip = ({ source, ...options }: OptimizationRun) =>
  printProgram(optimize(parseSourceOrThrow(source), options));

export const stripOnce = (source: string, pinned?: Set<string>) =>
  runStrip({ source, maximumIterations: SINGLE_ITERATION, clone: true, pinned });

export function strip(source: string): string {
  return STRIP_ATTEMPTS.map(({ maximumIterations, shouldClone }) =>
    runStrip({ source, maximumIterations, clone: shouldClone }),
  ).reduce((best, text) => (computeCost(text) < computeCost(best) ? text : best));
}

interface OptimizationSetting {
  shouldInvert: boolean;
  maximumIterations: number;
}
interface SettingResult {
  text: string;
  cost: number;
  shouldInvert: boolean;
  maximumIterations: number;
  chosen: string[];
  declined: string[];
  nextLimit: number;
}
function searchParsed(
  topLevels: TopLevel[],
  { shouldInvert, maximumIterations }: OptimizationSetting,
  pinned: Set<string> | undefined,
  joinProgram: (text: string) => string,
): SettingResult {
  const measureCost = (text: string) => computeCost(joinProgram(text));
  let nextLimit = Infinity;
  const canTry = (iterations: number) => {
    if (iterations > maximumIterations) nextLimit = Math.min(nextLimit, iterations);
    return iterations <= maximumIterations;
  };
  const report = { cloned: new Set<string>(), declined: new Set<string>() };
  let checkpoints: Search["checkpoints"] = new Map();
  let text = printProgram(
    optimize(topLevels, {
      report,
      maximumIterations,
      clone: true,
      pinned,
      shouldInvert,
      search: { canTry, checkpoints },
    }),
  );
  let cost = measureCost(text);
  let chosen = report.cloned;
  const omit = (name: string) => {
    const without = new Set(chosen);
    without.delete(name);
    const resume = checkpoints.get(name);
    if (!resume) return { text, cost, chosen: without, checkpoints };
    const earlier = new Map([...checkpoints].filter(([, point]) => point.pass < resume.pass));
    const trial = { cloned: new Set<string>() };
    const program = optimize(topLevels, {
      report: trial,
      maximumIterations,
      clone: without,
      pinned,
      shouldInvert,
      search: { canTry, checkpoints: earlier, resume },
    });
    const result = printProgram(program);
    return { text: result, cost: measureCost(result), chosen: without, checkpoints: earlier };
  };
  const trialCosts = [];
  let first: ReturnType<typeof omit> | undefined;
  for (const name of chosen) {
    const trial = omit(name);
    trialCosts.push({ name, cost: trial.cost });
    if (!first || trial.cost < first.cost) first = trial;
  }
  trialCosts.sort((left, right) => left.cost - right.cost);
  for (const { name } of trialCosts) {
    if (first && first.cost > cost) break;
    const trial = first ?? omit(name);
    first = undefined;
    if (trial.cost <= cost) ({ text, cost, chosen, checkpoints } = trial);
  }
  return {
    text,
    cost,
    shouldInvert,
    maximumIterations,
    chosen: [...chosen],
    declined: [...report.declined],
    nextLimit,
  };
}

function finishParsed(
  topLevels: TopLevel[],
  findResult: (setting: OptimizationSetting) => SettingResult,
  pinned: Set<string> | undefined,
  joinProgram: (text: string) => string,
): string {
  const measureCost = (text: string) => computeCost(joinProgram(text));
  const tryInversion = (shouldInvert: boolean): SettingResult[] => {
    const first = findResult({ shouldInvert, maximumIterations: SINGLE_ITERATION });
    const results = [first];
    let nextLimit = first.nextLimit;
    for (const maximumIterations of ITERATION_STEPS) {
      if (maximumIterations < nextLimit) continue;
      const result = findResult({ shouldInvert, maximumIterations });
      nextLimit = result.nextLimit;
      results.push(result);
    }
    return results;
  };
  const best = [...tryInversion(false), ...tryInversion(true)].reduce((leading, result) =>
    result.cost < leading.cost ? result : leading,
  );
  const { shouldInvert, maximumIterations } = best;
  const chosen = new Set(best.chosen);
  let { text } = best;
  const forced = new Set<string>();
  for (const name of best.declined) {
    if (!text.includes(`function ${name}(`)) continue;
    const trial = printProgram(
      optimize(topLevels, {
        maximumIterations,
        clone: chosen,
        pinned,
        shouldInvert,
        force: new Set(forced).add(name),
      }),
    );
    if (measureCost(trial) < measureCost(text)) {
      text = trial;
      forced.add(name);
    }
  }
  const hoisted = printProgram(
    hoistParameterValues(parseSourceOrThrow(text), pinned ?? new Set(), (program) =>
      measureCost(printProgram(program)),
    ),
  );
  return measureCost(hoisted) < measureCost(text) ? hoisted : text;
}

export function stripSmallest(
  source: string,
  pinned?: Set<string>,
  joinProgram: (text: string) => string = (text) => text,
): string {
  const topLevels = parseSourceOrThrow(source);
  return rememberingPasses(() =>
    finishParsed(
      topLevels,
      (setting) => searchParsed(topLevels, setting, pinned, joinProgram),
      pinned,
      joinProgram,
    ),
  );
}
