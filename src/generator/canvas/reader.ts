import { z } from "zod";
import type { Path, Problem } from "../menu/problem.ts";
import { findFailures } from "../menu/schema/describe/issues.ts";
import { placePart } from "./place.ts";
import { findValue, type Sources } from "./value.ts";
import { NEEDS_TEXT } from "../menu/schema/require/text.ts";
import { partSchema, type Part, type ValuePart } from "./schema.ts";

const list = z.array(z.unknown(), { error: "Use a list of canvas parts." }).default([]);

function describeIssues(issues: readonly z.core.$ZodIssue[], path: Path): Problem[] {
  return findFailures(issues, path).map(({ problem, removals }) => ({
    path: removals[0] ?? problem.path,
    message: problem.message,
  }));
}

function resolveValue(part: ValuePart, sources: Sources) {
  const value = findValue(part, sources);
  return value ? { ...part, value } : null;
}

export function readPart(input: unknown, sources: Sources) {
  const parsed = partSchema.safeParse(input);
  if (!parsed.success)
    return { given: null, placement: null, notes: describeIssues(parsed.error.issues, []) };
  const given = parsed.data;
  if (given.kind === "text" && !given.text)
    return { given, placement: null, notes: [{ path: ["text"], message: NEEDS_TEXT }] };
  const part = given.kind === "value" ? resolveValue(given, sources) : given;
  if (!part) {
    const note =
      "setting" in given
        ? {
            path: ["setting"],
            message: `There's no setting called "${given.setting}". Choose another setting.`,
          }
        : { path: ["source"], message: "Add profiles to show the profile name." };
    return { given, placement: null, notes: [note] };
  }
  const placement = placePart(part);
  return { given, placement, notes: placement.notes };
}

export function readCanvas(input: unknown, path: Path, sources: Sources) {
  const parts: Part[] = [];
  const notes: Problem[] = [];
  const result = list.safeParse(input);
  if (!result.success) return { parts, notes: describeIssues(result.error.issues, path) };
  result.data.forEach((value, index) => {
    const entry = readPart(value, sources);
    if (entry.placement) parts.push(entry.placement.part);
    for (const note of entry.notes) notes.push({ ...note, path: [...path, index, ...note.path] });
  });
  return { parts, notes };
}
