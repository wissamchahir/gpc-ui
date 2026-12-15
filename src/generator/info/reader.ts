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
  where: string,
): InfoRange {
  let style: Info["style"] = "number";
  let minimum = STORED_MINIMUM;
  let maximum = STORED_MAXIMUM;
  if (item.bar !== undefined && item.onOff)
    reportProblem(where, 'use either "bar" or "onOff", not both');
  if (item.bar !== undefined) {
    style = "bar";
    if (item.bar[0] >= item.bar[1]) reportProblem(where, BAR_RANGE_MESSAGE);
    else if (item.bar[0] < STORED_MINIMUM || item.bar[1] > STORED_MAXIMUM)
      reportProblem(where, `"bar" must be between ${STORED_MINIMUM} and ${STORED_MAXIMUM}`);
    else [minimum, maximum] = item.bar;
    if (unit !== "") reportProblem(where, 'a bar has no number to put a "unit" on');
  } else if (item.onOff) {
    style = "switch";
    minimum = 0;
    maximum = 1;
    if (unit !== "") reportProblem(where, 'ON and OFF have no "unit"');
  }
  return { style, minimum, maximum };
}

function readGivenRange(
  reportProblem: ReportProblem,
  item: ItemOf<"info">,
  range: InfoRange,
  where: string,
): InfoRange {
  const { style } = range;
  let { minimum, maximum } = range;
  for (const key of ["minimum", "maximum"] as const) {
    const given = item[key];
    if (given === undefined) continue;
    if (style !== "number")
      reportProblem(
        where,
        style === "bar"
          ? `a bar takes its range from "bar", so it has no "${key}"`
          : `ON and OFF have no "${key}"`,
      );
    else if (!Number.isInteger(given) || given < STORED_MINIMUM || given > STORED_MAXIMUM)
      reportProblem(
        where,
        `"${key}" must be a whole number from ${STORED_MINIMUM} to ${STORED_MAXIMUM}`,
      );
    else if (key === "minimum") minimum = given;
    else maximum = given;
  }
  if (minimum >= maximum)
    reportProblem(where, `"minimum" ${minimum} must be below "maximum" ${maximum}`);
  return { style, minimum, maximum };
}

function readBarLimits(
  reportProblem: ReportProblem,
  item: ItemOf<"info">,
  { style, minimum, maximum }: InfoRange,
  where: string,
): BarLimits {
  const limits: Record<"low" | "high", number | null> = { low: null, high: null };
  for (const key of ["low", "high"] as const) {
    const given = item[key];
    if (given === undefined) continue;
    if (style !== "bar")
      reportProblem(
        where,
        `"${key}" is where a bar turns inverted, so the row needs a "bar": [minimum, maximum]`,
      );
    else if (given < minimum || given > maximum)
      reportProblem(
        where,
        `"${key}" must be a whole number from ${minimum} to ${maximum}, the ends of the bar`,
      );
    else limits[key] = given;
  }
  if (limits.low !== null && limits.high !== null && limits.low >= limits.high)
    reportProblem(where, `"low" ${limits.low} must be below "high" ${limits.high}`);
  return limits;
}

function readBigInfo(
  reader: Reader,
  { style, minimum, maximum }: InfoRange,
  unit: string,
  where: string,
): BigInfo {
  if (style === "bar")
    reader.reportProblem(
      where,
      'a bar has no number to make big; use "look": "big" on a number or an "onOff" row',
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
  where: string,
): void {
  if (style !== "bar")
    reportProblem(
      where,
      'a graph row needs "bar": [minimum, maximum], the bottom and top of its plot',
    );
  if (limits.low !== null || limits.high !== null)
    reportProblem(where, 'a graph row has no "low" or "high"; they invert a bar');
}

export function readInfoItem(
  reader: Reader,
  item: ItemOf<"info">,
  screen: Screen,
  where: string,
): void {
  const {
    reportProblem,
    content: { infos, graphs },
  } = reader;
  const label = item.info;
  const variable = readVariable(reader, item.value, where);
  if (hasConstant(variable))
    reportProblem(
      where,
      `the info row "${label}" shows ${variable}, a built-in constant; it needs a variable from your own code, like "my_kills"; to plot a controller input, use a graph screen`,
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
  if (item.look !== "graph" && (item.samples !== undefined || item.every !== undefined))
    reportProblem(where, '"samples" and "every" are for "look": "graph"');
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
  screen.rows.push(createRow(reader, label, "info", infos.length - 1));
  if (bigInfo !== null) addSpaceRows(reader, screen, bigInfo.span);
}
