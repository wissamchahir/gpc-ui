import { buildFacts } from "../analysis/build-facts.ts";
import { absorbOffsets } from "../passes/tables/absorb-offsets.ts";
import { convertSingleStrings } from "../passes/cleanup/convert-single-strings.ts";
import { dropDeadScratchStores } from "../passes/stores/drop/dead-scratch.ts";
import { dropOverwrittenStores } from "../passes/stores/drop/overwritten.ts";
import { foldAll } from "../passes/folding/all-expressions.ts";
import { forwardScratch } from "../passes/stores/forward-scratch.ts";
import { inlineCalls } from "../passes/calls/inline.ts";
import { invertTables } from "../passes/tables/invert.ts";
import { mergeAdjacentIfs } from "../passes/merging/adjacent-conditionals.ts";
import { mergeBranchCalls } from "../passes/merging/branch-calls.ts";
import { mergeIdenticalTables } from "../passes/merging/identical-tables.ts";
import { propagateAcrossCalls } from "../passes/propagation/across-calls.ts";
import { propagateConstants } from "../passes/propagation/constants.ts";
import { findGlobalStores, removeGlobalStores } from "../passes/propagation/globals.ts";
import { refineFacts } from "../passes/folding/refine-facts.ts";
import { removeUnused } from "../passes/cleanup/remove-unused.ts";
import { reuseFunctions } from "../passes/calls/reuse-functions.ts";
import { scalarizeArrays } from "../passes/tables/scalarize-arrays.ts";
import { simplifyTopLevels } from "../passes/cleanup/simplify-top-levels.ts";
import { specializeFunctions } from "../passes/calls/specialize-functions.ts";
import { splitTableTests } from "../passes/tables/split-tests.ts";
import { tableizeExpressions } from "../passes/tables/tableize-expressions.ts";
import { trimConstantTables } from "../passes/tables/trim-constants.ts";
import type { Facts, ValueSets } from "../analysis/facts.ts";
import type { CloneChoice, NameLookup, PassReport, IterationLimit } from "./options.ts";
import type { TopLevel } from "../../gpc/ast.ts";

export interface Snapshot {
  readonly topLevels: TopLevel[];
  readonly facts: Facts;
  readonly remembered: ValueSets;
}

interface Options {
  readonly canTry: IterationLimit;
  readonly clone: CloneChoice;
  readonly pinned: Set<string>;
  readonly shouldInvert: boolean;
  readonly inlineMode: "statements" | "expressions";
  readonly force: NameLookup;
  readonly report: PassReport;
}

type Transformation = (topLevels: TopLevel[], facts: Facts) => TopLevel[];

function applyWithSharedFacts(
  topLevels: TopLevel[],
  facts: Facts,
  transformations: readonly Transformation[],
): TopLevel[] {
  return transformations.reduce((current, transform) => transform(current, facts), topLevels);
}

function prepareForCloning(
  topLevels: TopLevel[],
  { pinned, shouldInvert, canTry }: Options,
  remembered: ValueSets,
): Snapshot {
  const initialFacts = buildFacts(topLevels, new Map(), pinned, remembered);
  const folded = foldAll(topLevels, initialFacts);
  const stores = findGlobalStores(folded, initialFacts);
  const beforeRemovingStores = buildFacts(folded, stores.constantVariables, pinned, remembered);
  const prepared = applyWithSharedFacts(folded, beforeRemovingStores, [
    (current, facts) => removeGlobalStores(current, stores, facts),
    foldAll,
    (current, facts) => (shouldInvert ? foldAll(invertTables(current, facts), facts) : current),
    refineFacts,
    propagateConstants,
    (current, facts) => simplifyTopLevels(current, facts, canTry),
  ]);
  return {
    topLevels: prepared,
    facts: buildFacts(prepared, stores.constantVariables, pinned, remembered),
    remembered: new Map(remembered),
  };
}

export function runPipeline(
  topLevels: TopLevel[],
  options: Options,
  remembered: ValueSets,
  resume: Snapshot | undefined,
  recordCheckpoint: (snapshot: Snapshot) => void,
): { topLevels: TopLevel[]; beforeCloning: Snapshot } {
  const { canTry, clone, inlineMode, force, report } = options;
  const beforeCloning = resume
    ? { topLevels: resume.topLevels, facts: resume.facts, remembered: new Map(remembered) }
    : prepareForCloning(topLevels, options, remembered);
  const buildCurrentFacts = (current: TopLevel[]) =>
    buildFacts(
      current,
      beforeCloning.facts.constantVariables,
      beforeCloning.facts.pinned,
      remembered,
    );
  const simplify = (current: TopLevel[], facts: Facts) => simplifyTopLevels(current, facts, canTry);

  const forwarded = applyWithSharedFacts(beforeCloning.topLevels, beforeCloning.facts, [
    (current, facts) => (clone ? splitTableTests(current, facts, clone, report) : current),
    forwardScratch,
  ]);
  const beforeSpecializing = buildCurrentFacts(forwarded);
  const specialized = clone
    ? specializeFunctions(forwarded, beforeSpecializing, clone, report)
    : forwarded;

  const stages: readonly (readonly Transformation[])[] = [
    [
      (current, facts) => {
        recordCheckpoint(beforeCloning);
        return propagateAcrossCalls(current, facts);
      },
    ],
    [(current, facts) => inlineCalls(current, facts, canTry, inlineMode, force, report)],
    [foldAll, simplify],
    [tableizeExpressions],
    [mergeIdenticalTables],
    [scalarizeArrays],
    [mergeAdjacentIfs, mergeBranchCalls, dropOverwrittenStores],
    [dropDeadScratchStores, trimConstantTables, absorbOffsets],
    [foldAll, convertSingleStrings],
    [reuseFunctions],
    [removeUnused],
  ];
  return {
    topLevels: stages.reduce(
      (current, stage) => applyWithSharedFacts(current, buildCurrentFacts(current), stage),
      specialized,
    ),
    beforeCloning,
  };
}
