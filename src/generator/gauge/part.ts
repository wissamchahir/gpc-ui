import type { ResolvedMenu, ItemModel, ScreenModel } from "../resolve/model.ts";
import type { DrawingItem } from "../generate/menu-file.ts";
import { buildNumberArray, buildStringArray } from "../declarations/arrays.ts";
import { KIND_NUMBER } from "../items/kinds.ts";
import { encodeFlag } from "../declarations/encode-flag.ts";
import { buildEnumDefines } from "../declarations/enum-defines.ts";
import { findIndexOrFirst } from "../lookup/index-or-first.ts";
import type { LibraryPart } from "../library/part.ts";
import { FONT_CELL, formatNumber } from "../menu/measure/geometry.ts";
import { GAUGE_LOOKS } from "./schema.ts";

const GAUGE_POINTS = 21;

const GAUGE_SWEEP = 240;

const MAJOR_EVERY = 5;

const HALF_TURN_DEGREES = 180;

const TRIGONOMETRY_SCALE = 100;

const calculateAngle = (point: number) =>
  ((HALF_TURN_DEGREES +
    (GAUGE_SWEEP - HALF_TURN_DEGREES) / 2 -
    (GAUGE_SWEEP * point) / (GAUGE_POINTS - 1)) *
    Math.PI) /
  HALF_TURN_DEGREES;

const listGaugeValues = (trigonometry: (angle: number) => number) =>
  Array.from({ length: GAUGE_POINTS }, (_, point) =>
    Math.round(TRIGONOMETRY_SCALE * trigonometry(calculateAngle(point))),
  );

const listGaugeScreens = (menu: ResolvedMenu) =>
  menu.screens.flatMap((screen) => {
    const item = menu.items[screen.first];
    return screen.kind === "gauge" && item !== undefined ? [{ screen, item }] : [];
  });

function buildGauge({ screen, item }: { screen: ScreenModel; item: ItemModel }) {
  const source: DrawingItem = screen.source ?? {};
  const { look, showLimits } = source;
  const low = formatNumber(item.minimum, item.decimals);
  const high = formatNumber(item.maximum, item.decimals);
  return {
    look: findIndexOrFirst(GAUGE_LOOKS, (candidate) => candidate === look),
    live: item.kind === KIND_NUMBER.INFO,
    limits: showLimits === true,
    low,
    high,
    characters: Math.max(low.length, high.length) + item.unit.length,
  };
}

export const gaugePart: LibraryPart = {
  name: "gauge",
  file: "gauge/library",
  screenKind: "gauge",
  isUsed: (menu) => listGaugeScreens(menu).length > 0,
  buildHeader: (menu) => {
    const screens = listGaugeScreens(menu);
    const gauges = screens.map(buildGauge);
    return [
      `define GAUGE_POINTS = ${GAUGE_POINTS};`,
      `define GAUGE_TRIGONOMETRY_SCALE = ${TRIGONOMETRY_SCALE};`,
      `define GAUGE_TICK_INTERVAL = ${MAJOR_EVERY};`,
      ...buildEnumDefines("GAUGE", GAUGE_LOOKS),
      `define IS_GAUGE_LIVE = ${encodeFlag(gauges.some((gauge) => gauge.live))};`,
      `define HAS_GAUGE_LIMITS = ${encodeFlag(gauges.some((gauge) => gauge.limits))};`,
      buildNumberArray("GAUGE_COSINE", listGaugeValues(Math.cos), "gauge"),
      buildNumberArray("GAUGE_SINE", listGaugeValues(Math.sin), "gauge"),
      buildNumberArray(
        "SCREENS_GAUGE",
        menu.screens.map((screen) => findIndexOrFirst(screens, (gauge) => gauge.screen === screen)),
        "gauge",
      ),
      buildNumberArray(
        "GAUGE_LOOK",
        gauges.map((gauge) => gauge.look),
        "gauge",
      ),
      buildNumberArray(
        "GAUGE_CHARACTERS",
        gauges.map((gauge) => gauge.characters),
        "gauge",
      ),
      buildNumberArray(
        "GAUGE_HAS_LIMITS",
        gauges.map((gauge) => encodeFlag(gauge.limits)),
        "gauge",
      ),
      buildNumberArray(
        "GAUGE_LIMIT_WIDTH",
        gauges.map((gauge) =>
          gauge.limits ? FONT_CELL.small.width * Math.max(gauge.low.length, gauge.high.length) : 0,
        ),
        "gauge",
      ),
      buildNumberArray(
        "GAUGE_LOW_LENGTH",
        gauges.map((gauge) => gauge.low.length),
        "gauge",
      ),
      buildStringArray(
        "GAUGE_LOW",
        gauges.map((gauge) => gauge.low),
      ),
      buildStringArray(
        "GAUGE_HIGH",
        gauges.map((gauge) => gauge.high),
      ),
    ];
  },
  placeholders: [],
};
