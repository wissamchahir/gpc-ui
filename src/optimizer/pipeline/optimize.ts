import { separateParameters } from "../passes/calls/separate-parameters.ts";
import { runPipeline } from "./run.ts";
import type { Snapshot } from "./run.ts";
import { printProgram } from "../syntax/print.ts";
import type { ValueSets } from "../analysis/facts.ts";
import { SINGLE_ITERATION, isCloneAllowed } from "./options.ts";
import type {
  CloneChoice,
  NameLookup,
  NameRecorder,
  PassReport,
  IterationLimit,
} from "./options.ts";
import type { TopLevel } from "../../gpc/ast.ts";

export type { CloneChoice } from "./options.ts";

const MAXIMUM_PASSES = 60;
const LATE_PASS = 4;
const KEPT_PASSES = 100;

interface Report {
  cloned?: Set<string>;
  declined?: Set<string>;
}

interface Checkpoint extends Snapshot {
  pass: number;
  previousText: string;
}

export interface Search {
  canTry: IterationLimit;
  checkpoints: Map<string, Checkpoint>;
  resume?: Checkpoint;
}

interface OptimizeOptions {
  report?: Report | undefined;
  maximumIterations?: number | undefined;
  clone?: CloneChoice | undefined;
  pinned?: Set<string> | undefined;
  shouldInvert?: boolean | undefined;
  force?: NameLookup | undefined;
  search?: Search | undefined;
}

interface PassOptions {
  readonly maximumIterations: number;
  readonly canTry: IterationLimit;
  readonly clone: CloneChoice;
  readonly pinned: Set<string>;
  readonly shouldInvert: boolean;
  readonly force: NameLookup;
  readonly search: Search | undefined;
}

type Question =
  | { kind: "iterations"; iterations: number; answer: boolean }
  | { kind: "clone"; name: string; answer: boolean }
  | { kind: "force"; name: string; answer: boolean };

interface PassResult {
  questions: Question[];
  topLevels: TopLevel[];
  text: string;
  remembered: ValueSets;
  cloned: string[];
  declined: string[];
  beforeCloning: Snapshot;
}

interface PassKeyParts {
  readonly text: string;
  readonly isLate: boolean;
  readonly shouldInvert: boolean;
  readonly isCloning: boolean;
  readonly pinned: Set<string>;
}

let passes: Map<string, PassResult[]> | undefined;
let keptPasses = 0;

export function rememberingPasses<Result>(work: () => Result): Result {
  if (passes) return work();
  passes = new Map();
  keptPasses = 0;
  try {
    return work();
  } finally {
    passes = undefined;
  }
}

function createPassKey(
  { text, isLate, shouldInvert, isCloning, pinned }: PassKeyParts,
  remembered: ValueSets,
): string {
  const memory = [...remembered]
    .map(([name, values]) => `${name}=${[...values].join(",")}`)
    .join(";");
  return `${isLate}|${shouldInvert}|${isCloning}|${[...pinned].join(",")}|${memory}|${text}`;
}

export function optimize(topLevels: TopLevel[], options: OptimizeOptions = {}): TopLevel[] {
  const {
    report,
    maximumIterations = SINGLE_ITERATION,
    clone = true,
    pinned = new Set<string>(),
    shouldInvert = false,
    force = new Set<string>(),
    search,
  } = options;
  return optimizePasses(topLevels, report, {
    maximumIterations,
    canTry: search?.canTry ?? ((iterations) => iterations <= maximumIterations),
    clone,
    pinned,
    shouldInvert,
    force,
    search,
  });
}

function answerQuestion(question: Question, options: PassOptions): boolean {
  switch (question.kind) {
    case "iterations":
      return question.iterations <= options.maximumIterations;
    case "force":
      return options.force.has(question.name);
    case "clone":
      return isCloneAllowed(options.clone, question.name);
    default: {
      const unreachable: never = question;
      return unreachable;
    }
  }
}

function findStoredPass(
  rememberedPasses: Map<string, PassResult[]> | undefined,
  key: string | undefined,
  options: PassOptions,
): PassResult | undefined {
  if (key === undefined) return undefined;
  return rememberedPasses
    ?.get(key)
    ?.find((stored) =>
      stored.questions.every((question) => answerQuestion(question, options) === question.answer),
    );
}

function storePass(
  rememberedPasses: Map<string, PassResult[]>,
  key: string,
  result: PassResult,
): void {
  const list = rememberedPasses.get(key) ?? [];
  list.push(result);
  rememberedPasses.delete(key);
  rememberedPasses.set(key, list);
  keptPasses++;
  while (keptPasses > KEPT_PASSES) {
    const oldest = rememberedPasses.entries().next().value;
    if (!oldest) break;
    rememberedPasses.delete(oldest[0]);
    keptPasses -= oldest[1].length;
  }
}

interface PassState {
  readonly pass: number;
  readonly previousText: string;
  readonly remembered: ValueSets;
  readonly current: TopLevel[];
}

function replayPass(
  result: PassResult,
  { pass, previousText }: PassState,
  report: Report | undefined,
  options: PassOptions,
): void {
  const { canTry, search } = options;
  for (const question of result.questions)
    if (question.kind === "iterations") canTry(question.iterations);
  for (const name of result.cloned) report?.cloned?.add(name);
  for (const name of result.declined) report?.declined?.add(name);
  if (search && report?.cloned) {
    const checkpoint = {
      topLevels: result.beforeCloning.topLevels,
      facts: result.beforeCloning.facts,
      remembered: new Map(result.beforeCloning.remembered),
      pass,
      previousText,
    };
    for (const name of report.cloned)
      if (!search.checkpoints.has(name)) search.checkpoints.set(name, checkpoint);
  }
}

function runFreshPass(
  state: PassState,
  isResuming: boolean,
  report: Report | undefined,
  options: PassOptions,
): PassResult {
  const { canTry, clone, pinned, shouldInvert, force, search } = options;
  const { pass, previousText, remembered, current } = state;
  const questions: Question[] = [];
  const askAndRecordIterations: IterationLimit = (iterations) => {
    const isAllowed = canTry(iterations);
    questions.push({ kind: "iterations", iterations, answer: isAllowed });
    return isAllowed;
  };
  const createAsker = (kind: "clone" | "force", lookup: NameLookup | true): NameLookup => ({
    has: (name: string) => {
      const isAffirmed = lookup === true || lookup.has(name);
      questions.push({ kind, name, answer: isAffirmed });
      return isAffirmed;
    },
  });
  const choice: CloneChoice = clone === false ? clone : createAsker("clone", clone);
  const cloned: string[] = [];
  const declined: string[] = [];
  const createRecorder = (target: Set<string> | undefined, list: string[]): NameRecorder => ({
    add: (name: string) => {
      list.push(name);
      target?.add(name);
    },
  });
  const passReport: PassReport = {
    cloned: createRecorder(report?.cloned, cloned),
    declined: createRecorder(report?.declined, declined),
  };
  const outcome = runPipeline(
    current,
    {
      canTry: askAndRecordIterations,
      clone: choice,
      pinned,
      shouldInvert,
      inlineMode: pass >= LATE_PASS ? "statements" : "expressions",
      force: createAsker("force", force),
      report: passReport,
    },
    remembered,
    isResuming ? search?.resume : undefined,
    (snapshot) => {
      if (!search || !report?.cloned) return;
      const checkpoint = { ...snapshot, pass, previousText };
      for (const name of report.cloned)
        if (!search.checkpoints.has(name)) search.checkpoints.set(name, checkpoint);
    },
  );
  return {
    questions,
    topLevels: outcome.topLevels,
    text: printProgram(outcome.topLevels),
    remembered: new Map(remembered),
    cloned,
    declined,
    beforeCloning: outcome.beforeCloning,
  };
}

function optimizePasses(
  topLevels: TopLevel[],
  report: Report | undefined,
  options: PassOptions,
): TopLevel[] {
  const { clone, pinned, shouldInvert, search } = options;
  const resume = search?.resume;
  const rememberedPasses = passes;
  let remembered = new Map(resume?.remembered);
  let current = resume?.topLevels ?? separateParameters(topLevels);
  let previousText = resume?.previousText ?? printProgram(current);
  for (let pass = resume?.pass ?? 1; pass <= MAXIMUM_PASSES; pass++) {
    const isResuming = resume !== undefined && pass === resume.pass;
    const state: PassState = { pass, previousText, remembered, current };
    const key =
      rememberedPasses && !isResuming
        ? createPassKey(
            {
              text: previousText,
              isLate: pass >= LATE_PASS,
              shouldInvert,
              isCloning: clone !== false,
              pinned,
            },
            remembered,
          )
        : undefined;
    let result = findStoredPass(rememberedPasses, key, options);
    if (result) {
      replayPass(result, state, report, options);
      remembered = new Map(result.remembered);
    } else {
      result = runFreshPass(state, isResuming, report, options);
      if (key !== undefined && rememberedPasses) storePass(rememberedPasses, key, result);
    }
    current = result.topLevels;
    const text = result.text;
    if (text === previousText) {
      if (pass >= LATE_PASS) break;
      pass = LATE_PASS - 1;
    }
    previousText = text;
  }
  return current;
}
