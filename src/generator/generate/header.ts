import type { ResolvedMenu } from "../resolve/model.ts";
import { buildSaveLines } from "../saved/header.ts";
import { buildActionDefineLines } from "../action/defines.ts";
import { buildActionThenLines } from "../action/header.ts";
import { buildBackLines } from "./header/back.ts";
import { buildChoiceLines } from "../choice/header.ts";
import { buildDepthLines } from "./header/depth.ts";
import { buildDigitLines } from "../digits/header.ts";
import { buildEnumDefineLines } from "./header/enum-define.ts";
import { buildFoldLines } from "../heading/header.ts";
import { buildHiddenLines } from "./header/hidden.ts";
import { buildHintLengthLines } from "./header/hint/length.ts";
import { buildHintLines } from "./header/hint/text.ts";
import { buildItemDefineLines } from "./header/defines.ts";
import { buildItemFlagLines } from "./header/flags.ts";
import { buildItemKindLines } from "./header/kinds.ts";
import { buildKindDefineLines } from "./header/kind-define.ts";
import { buildLabelLines } from "./header/label.ts";
import { buildLegendLines } from "../info/header.ts";
import { buildMeterLines } from "../gauge/header.ts";
import { buildNumberLines } from "../number/header.ts";
import { buildOptionTextLines } from "../choice/options.ts";
import { buildPanelLines } from "../panel/header.ts";
import { buildRangeLines } from "../range/header.ts";
import { buildScreenLines } from "./header/screen.ts";
import { buildSegmentLines } from "../choice/segments.ts";
import { buildSkipLines } from "./header/skip.ts";
import { buildSpanLines } from "./header/span.ts";
import { buildSwitchTextLines } from "../switch/header.ts";
import { buildTableLines } from "../table/header.ts";
import { buildTargetLines } from "./header/target.ts";
import { buildTitleLines } from "./header/title.ts";
import { buildTraceLines } from "./header/trace.ts";
import { buildValueLines } from "./header/value.ts";
import { buildWrapLines } from "../number/wrap.ts";
import { encodeFlag } from "../declarations/encode-flag.ts";

type Section = (menu: ResolvedMenu, shouldUnrollItems: boolean) => readonly string[];

const buildUnrollLines: Section = (_, shouldUnrollItems) => [
  `define SHOULD_UNROLL_ITEMS = ${encodeFlag(shouldUnrollItems)};`,
];

const buildFoldStartLines: Section = (menu) => [`define FOLD_START = ${menu.folds.start};`];

const SECTIONS_IN_ORDER: readonly Section[] = [
  buildNumberLines,
  buildWrapLines,
  buildValueLines,
  buildChoiceLines,
  buildUnrollLines,
  buildMeterLines,
  buildSpanLines,
  buildTraceLines,
  buildSegmentLines,
  buildItemFlagLines,
  buildSwitchTextLines,
  buildFoldLines,
  buildDepthLines,
  buildFoldStartLines,
  buildHiddenLines,
  buildSkipLines,
  buildPanelLines,
  buildDigitLines,
  buildItemDefineLines,
  buildKindDefineLines,
  buildSaveLines,
  buildActionDefineLines,
  buildEnumDefineLines,
  buildScreenLines,
  buildTitleLines,
  buildTableLines,
  buildItemKindLines,
  buildLabelLines,
  buildHintLines,
  buildLegendLines,
  buildBackLines,
  buildHintLengthLines,
  buildRangeLines,
  buildTargetLines,
  buildActionThenLines,
  buildOptionTextLines,
];

export function buildHeader(menu: ResolvedMenu, shouldUnrollItems = false): string {
  const lines = SECTIONS_IN_ORDER.flatMap((section) => section(menu, shouldUnrollItems));
  return lines.join("\n") + "\n";
}
