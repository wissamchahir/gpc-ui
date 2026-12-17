import type { LibraryPart } from "./part.ts";
import { dialogPart } from "../dialog/part.ts";
import { holdPart } from "../hold/part.ts";
import { messagePart } from "../message/part.ts";
import { textPart } from "../text/part.ts";
import { stepsPart } from "../steps/part.ts";
import { tabMemoryPart } from "../tabs/memory.ts";
import { tabsPart } from "../tabs/part.ts";
import { picturePart } from "../picture/part.ts";
import { canvasPart } from "../canvas/part.ts";
import { startPart } from "../start/part.ts";
import { inputPart } from "../input/part.ts";
import { statusPart } from "../status/part.ts";
import { graphPart } from "../graph/part.ts";
import { gridPart } from "../grid/part.ts";
import { savedPart } from "../saved/part.ts";
import { profilesPart } from "../profiles/part.ts";
import { pickPart } from "../pick/part.ts";
import { digitsPart } from "../digits/part.ts";
import { resultPart } from "../result/part.ts";
import { panelPart } from "../panel/part.ts";
import { tablePart } from "../table/part.ts";
import { dashboardPart } from "../dashboard/part.ts";
import { pagedPart } from "../paged/part.ts";
import { selectorPart } from "../selector/part.ts";
import { carouselPart } from "../carousel/part.ts";
import { progressPart } from "../progress/part.ts";
import { spinnerPart } from "../spinner/part.ts";
import { screenSaverPart } from "../screen-saver/part.ts";
import { gaugePart } from "../gauge/part.ts";
import { morePart } from "../more-arrows/part.ts";

export const LIBRARY_PARTS: readonly LibraryPart[] = [
  dialogPart,
  holdPart,
  messagePart,
  textPart,
  stepsPart,
  tabMemoryPart,
  tabsPart,
  picturePart,
  canvasPart,
  startPart,
  inputPart,
  statusPart,
  graphPart,
  gridPart,
  savedPart,
  profilesPart,
  pickPart,
  digitsPart,
  resultPart,
  panelPart,
  tablePart,
  dashboardPart,
  pagedPart,
  selectorPart,
  carouselPart,
  progressPart,
  spinnerPart,
  screenSaverPart,
  gaugePart,
  morePart,
];
