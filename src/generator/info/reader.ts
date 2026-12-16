import { hasConstant } from "../../simulator/device/constants.ts";
import { DEFAULT_VALUE_WORDS } from "../words/read.ts";
import { FONT_CELL, formatNumber } from "../menu/measure/geometry.ts";
import { STORED_MAXIMUM, STORED_MINIMUM } from "../menu/limits.ts";
import type { BigInfo, Info, Screen } from "../menu/model.ts";
import type { ItemOf, Reader, ReportProblem } from "../menu/reader.ts";
import { addSpaceRows, createRow } from "../menu/reader.ts";
import { chooseBigFont } from "../menu/row/looks.ts";
import { readSampling, readUnit, readVariable } from "../menu/values/read.ts";
import { BAR_RANGE_MESSAGE } from "../menu/schema/item/bar.ts";
import { mention } from "../menu/mention.ts";
import type { Path } from "../menu/problem.ts";

interface InfoRange {
  readonly style: Info["style"];
  readonly minimum: number;
  readonly maximum: number;
}

interface BarLimits {
  readonly low: number | null;
  readonly high: number | null;
}

function readRangeStyle(
  reportProblem: ReportProblem,
  item: ItemOf<"info">,
  unit: string,
  where: Path,
): InfoRange {
  let style: Info["style"] = "number";
  let minimum = STORED_MINIMUM;
  let maximum = STORED_MAXIMUM;
  if (item.bar !== undefined && item.onOff)
    reportProblem(
      [...where, "onOff"],
      `A row shows a bar or ON and OFF, not both. Take out ${mention("bar")}, or take out this one.`,
    );
  if (item.bar !== undefined) {
    style = "bar";
    if (item.bar[0] >= item.bar[1]) reportProblem([...where, "bar"], BAR_RANGE_MESSAGE);
    else if (item.bar[0] < STORED_MINIMUM || item.bar[1] > STORED_MAXIMUM)
      reportProblem([...where, "bar"], `Use numbers from ${STORED_MINIMUM} to ${STORED_MAXIMUM}.`);
    else [minimum, maximum] = item.bar;
    if (unit !== "") reportProblem([...where, "unit"], "A bar has no unit. Take out the unit.");
  } else if (item.onOff) {
    style = "switch";
    minimum = 0;
    maximum = 1;
    if (unit !== "")
      reportProblem([...where, "unit"], "ON and OFF have no unit. Take out the unit.");
  }
  return { style, minimum, maximum };
}

function readGivenRange(
  reportProblem: ReportProblem,
  item: ItemOf<"info">,
  range: InfoRange,
  where: Path,
): InfoRange {
  const { style } = range;
  let { minimum, maximum } = range;
  for (const key of ["minimum", "maximum"] as const) {
    const given = item[key];
    if (given === undefined) continue;
    if (style !== "number")
      reportProblem(
        [...where, key],
        style === "bar"
          ? `A bar takes its range from ${mention("bar")}. Take out this setting.`
          : "ON and OFF have no range. Take out this setting.",
      );
    else if (!Number.isInteger(given) || given < STORED_MINIMUM || given > STORED_MAXIMUM)
      reportProblem(
        [...where, key],
        `Use a whole number from ${STORED_MINIMUM} to ${STORED_MAXIMUM}.`,
      );
    else if (key === "minimum") minimum = given;
    else maximum = given;
  }
  if (minimum >= maximum)
    reportProblem([...where, "maximum"], `Use a maximum above the minimum, ${minimum}.`);
  return { style, minimum, maximum };
}

function readBarLimits(
  reportProblem: ReportProblem,
  item: ItemOf<"info">,
  { style, minimum, maximum }: InfoRange,
  where: Path,
): BarLimits {
  const limits: Record<"low" | "high", number | null> = { low: null, high: null };
  for (const key of ["low", "high"] as const) {
    const given = item[key];
    if (given === undefined) continue;
    if (style !== "bar")
      reportProblem(
        [...where, key],
        `This is where a bar turns inverted, and this row has no bar. Add ${mention("bar")}.`,
      );
    else if (given < minimum || given > maximum)
      reportProblem(
        [...where, key],
        `Use a whole number from ${minimum} to ${maximum}, the ends of the bar.`,
      );
    else limits[key] = given;
  }
  if (limits.low !== null && limits.high !== null && limits.low >= limits.high)
    reportProblem([...where, "high"], `Use a high limit above the low limit, ${limits.low}.`);
  return limits;
}

function readBigInfo(
  reader: Reader,
  { style, minimum, maximum }: InfoRange,
  unit: string,
  where: Path,
): BigInfo {
  if (style === "bar")
    reader.reportProblem(
      [...where, "look"],
      `A bar has no number to make big. Change the ${mention("look")}, or take out ${mention("bar")}.`,
    );
  const characters =
    style === "switch"
      ? DEFAULT_VALUE_WORDS.switchCharacters
      : Math.max(formatNumber(minimum, 0).length, formatNumber(maximum, 0).length) + unit.length;
  const font = chooseBigFont(characters);
  return {
    font,
    span: Math.ceil((FONT_CELL.small.height + FONT_CELL[font].height) / reader.rowStep),
  };
}

function checkGraphRow(
  reportProblem: ReportProblem,
  style: Info["style"],
  limits: BarLimits,
  where: Path,
): void {
  if (style !== "bar")
    reportProblem(
      [...where, "look"],
      `A graph row needs a bar for the bottom and top of its plot. Add ${mention("bar")}.`,
    );
  for (const key of ["low", "high"] as const)
    if (limits[key] !== null)
      reportProblem([...where, key], "A graph row has no inverted bar. Take out this limit.");
}

export function readInfoItem(
  reader: Reader,
  item: ItemOf<"info">,
  screen: Screen,
  where: Path,
  source: Path = [...where, "info"],
): void {
  const {
    reportProblem,
    content: { infos, graphs },
  } = reader;
  const label = item.info;
  const variable = readVariable(reader, item.value, [...where, "value"]);
  if (hasConstant(variable))
    reportProblem(
      [...where, "value"],
      `"${variable}" is a built-in constant, not a variable from your own code. Use a variable like "my_kills", or use a graph to plot a controller input.`,
    );
  const unit = item.unit === undefined ? "" : readUnit(reader, item.unit, where);
  const range = readGivenRange(
    reportProblem,
    item,
    readRangeStyle(reportProblem, item, unit, where),
    where,
  );
  const { style, minimum, maximum } = range;
  const limits = readBarLimits(reportProblem, item, range, where);
  if (item.look !== "graph")
    for (const key of ["samples", "every"] as const)
      if (item[key] !== undefined)
        reportProblem(
          [...where, key],
          `Only a graph row has this setting. Set ${mention("look")} to graph, or take out this setting.`,
        );
  const bigInfo = item.look === "big" ? readBigInfo(reader, range, unit, where) : null;
  if (item.look === "graph") {
    checkGraphRow(reportProblem, style, limits, where);
    graphs.push({
      variable,
      minimum,
      maximum,
      unit: "",
      screen: reader.content.screens.indexOf(screen),
      info: infos.length,
      ...readSampling(item, "row"),
    });
  }
  infos.push({
    label,
    variable,
    style,
    minimum,
    maximum,
    unit,
    low: limits.low,
    high: limits.high,
    big: bigInfo,
  });
  screen.rows.push(createRow(reader, { label, kind: "info", argument: infos.length - 1, source }));
  if (bigInfo !== null) addSpaceRows(reader, screen, bigInfo.span, source);
}
