import {
  GRAPH_SAMPLE_MILLISECONDS,
  GRAPH_SAMPLES,
  MAXIMUM_UNIT_LENGTH,
  STORED_MAXIMUM,
  STORED_MINIMUM,
} from "../limits.ts";
import { mention } from "../mention.ts";
import type { Path } from "../problem.ts";
import type { Reader } from "../reader.ts";
import { checkTextFits } from "../measure/text.ts";

const STORED_TOLERANCE = 1e-6;

export function readStoredValue(
  reader: Reader,
  value: number,
  decimals: number,
  where: Path,
): number {
  const scaled = value * 10 ** decimals;
  if (Math.abs(scaled - Math.round(scaled)) > STORED_TOLERANCE)
    reader.reportProblem(
      where,
      `${value} has more than ${decimals} decimal${decimals === 1 ? "" : "s"}. Use ${decimals === 0 ? "a whole number" : `at most ${decimals} decimal${decimals === 1 ? "" : "s"}`}, or raise ${mention("decimals")}.`,
    );
  return Math.round(scaled);
}
export function readUnit(reader: Reader, given: string, where: Path): string {
  checkTextFits(given, [...where, "unit"], MAXIMUM_UNIT_LENGTH, reader.reportProblem);
  return given;
}
export function readUnits(
  reader: Reader,
  item: {
    unit?: string | undefined;
    decimals?: number | undefined;
    bar?: boolean | undefined;
  },
  where: Path,
): { decimals: number; unit: string } {
  const decimals = item.decimals ?? 0;
  if (item.unit === undefined) return { decimals, unit: "" };
  const unit = readUnit(reader, item.unit, where);
  if (item.bar)
    reader.reportProblem(
      [...where, "unit"],
      "A bar has no number to put a unit on. Take out the unit.",
    );
  return { decimals, unit };
}
export function readSpan(
  reader: Reader,
  item: { minimum: number; maximum: number; step?: number | undefined },
  decimals: number,
  where: Path,
): { minimum: number; maximum: number; step: number } {
  const { reportProblem } = reader;
  const minimumPath = [...where, "minimum"];
  const maximumPath = [...where, "maximum"];
  const stepPath = [...where, "step"];
  const minimum = readStoredValue(reader, item.minimum, decimals, minimumPath);
  const maximum = readStoredValue(reader, item.maximum, decimals, maximumPath);
  const step = item.step === undefined ? 1 : readStoredValue(reader, item.step, decimals, stepPath);
  const scale = 10 ** decimals;
  const allowedRange = `Use a number from ${STORED_MINIMUM / scale} to ${STORED_MAXIMUM / scale}.`;
  if (minimum >= maximum) reportProblem(maximumPath, "Use a maximum above the minimum.");
  else {
    if (minimum < STORED_MINIMUM) reportProblem(minimumPath, allowedRange);
    if (maximum > STORED_MAXIMUM) reportProblem(maximumPath, allowedRange);
  }
  if (step < 1) reportProblem(stepPath, `Use a step of at least ${1 / scale}.`);
  return { minimum, maximum, step };
}
export function readVariable(reader: Reader, variable: string, where: Path): string {
  if (variable.startsWith("_"))
    reader.reportProblem(
      where,
      `"${variable}" starts with _, which the menu keeps for its own names. Pick another name.`,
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
