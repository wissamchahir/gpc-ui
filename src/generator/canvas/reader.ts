import { z } from "zod";
import type { Path, Problem } from "../menu/problem.ts";
import { findFailures } from "../menu/schema/describe/issues.ts";
import { placePart } from "./place.ts";
import { findValue, type Sources } from "./value.ts";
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

export function readCanvas(input: unknown, path: Path, sources: Sources) {
  const parts: Part[] = [];
  const notes: Problem[] = [];
  const result = list.safeParse(input);
  if (!result.success) return { parts, notes: describeIssues(result.error.issues, path) };
  result.data.forEach((value, index) => {
    const where = [...path, index];
    const parsed = partSchema.safeParse(value);
    if (!parsed.success) {
      for (const note of describeIssues(parsed.error.issues, where)) notes.push(note);
      return;
    }
    const given = parsed.data;
    const part = given.kind === "value" ? resolveValue(given, sources) : given;
    if (!part) {
      notes.push({
        path: [...where, "setting" in given ? "setting" : "source"],
        message:
          "setting" in given
            ? `There's no setting called "${given.setting}". Choose another setting.`
            : "Add profiles to show the profile name.",
      });
      return;
    }
    const placed = placePart(part);
    parts.push(placed.part);
    for (const note of placed.notes) notes.push({ ...note, path: [...where, ...note.path] });
  });
  return { parts, notes };
}
