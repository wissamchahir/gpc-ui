import {
  GRAPH_SAMPLE_MILLISECONDS,
  GRAPH_SAMPLES,
  MAXIMUM_UNIT_LENGTH,
  STORED_MAXIMUM,
  STORED_MINIMUM,
} from "../limits.ts";
import type { Reader } from "../reader.ts";
import { checkTextFits } from "../measure/text.ts";

const STORED_TOLERANCE = 1e-6;

export function readStoredValue(
  reader: Reader,
  value: number,
  decimals: number,
  name: string,
  where: string,
): number {
  const scaled = value * 10 ** decimals;
  if (Math.abs(scaled - Math.round(scaled)) > STORED_TOLERANCE)
    reader.reportProblem(
      where,
      `"${name}" ${value} has more than ${decimals} decimal${decimals === 1 ? "" : "s"}`,
    );
  return Math.round(scaled);
}
export function readUnit(reader: Reader, given: string, where: string): string {
  checkTextFits(given, `${where} unit`, MAXIMUM_UNIT_LENGTH, reader.reportProblem);
  return given;
}
export function readUnits(
  reader: Reader,
  item: {
    unit?: string | undefined;
    decimals?: number | undefined;
    bar?: boolean | undefined;
  },
  where: string,
): { decimals: number; unit: string } {
  const decimals = item.decimals ?? 0;
  if (item.unit === undefined) return { decimals, unit: "" };
  const unit = readUnit(reader, item.unit, where);
  if (item.bar) reader.reportProblem(where, 'a bar has no number to put a "unit" on');
  return { decimals, unit };
}
export function readSpan(
  reader: Reader,
  item: { minimum: number; maximum: number; step?: number | undefined },
  decimals: number,
  where: string,
): { minimum: number; maximum: number; step: number } {
  const { reportProblem } = reader;
  const minimum = readStoredValue(reader, item.minimum, decimals, "minimum", where);
  const maximum = readStoredValue(reader, item.maximum, decimals, "maximum", where);
  const step =
    item.step === undefined ? 1 : readStoredValue(reader, item.step, decimals, "step", where);
  if (minimum >= maximum)
    reportProblem(where, '"minimum" and "maximum" must be numbers with minimum below maximum');
  else if (minimum < STORED_MINIMUM || maximum > STORED_MAXIMUM)
    reportProblem(
      where,
      `minimum and maximum must be between ${STORED_MINIMUM} and ${STORED_MAXIMUM}${decimals > 0 ? ` once multiplied by ${10 ** decimals}, because that is how they are stored` : ""}`,
    );
  if (step < 1)
    reportProblem(
      where,
      decimals === 0
        ? '"step" must be a whole number of 1 or more'
        : `"step" must be at least ${1 / 10 ** decimals}`,
    );
  return { minimum, maximum, step };
}
export function readVariable(reader: Reader, variable: string, where: string): string {
  if (variable.startsWith("_"))
    reader.reportProblem(
      where,
      `"${variable}" starts with _, which GPC UI keeps for its own names; name your variable something else`,
    );
  return variable;
}
export function readSampling(
  item: { samples?: number | undefined; every?: number | undefined },
  kind: "screen" | "row",
): { samples: number; everyMilliseconds: number } {
  return {
    samples: item.samples ?? GRAPH_SAMPLES[kind].initial,
    everyMilliseconds: item.every ?? GRAPH_SAMPLE_MILLISECONDS.initial,
  };
}
