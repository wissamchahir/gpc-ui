import { z } from "zod";
import type { Path, Problem } from "../menu/problem.ts";
import { findFailures } from "../menu/schema/describe/issues.ts";
import { placePart } from "./place.ts";
import { partSchema, type Part } from "./schema.ts";

const list = z.array(z.unknown(), { error: "Use a list of canvas parts." }).default([]);

export function readCanvas(input: unknown, path: Path) {
  const parts: Part[] = [];
  const notes: Problem[] = [];
  const result = list.safeParse(input);
  if (!result.success) {
    return {
      parts,
      notes: findFailures(result.error.issues, path).map((failure) => failure.problem),
    };
  }
  result.data.forEach((value, index) => {
    const where = [...path, index];
    const parsed = partSchema.safeParse(value);
    if (!parsed.success) {
      for (const { problem } of findFailures(parsed.error.issues, where)) notes.push(problem);
      return;
    }
    const placed = placePart(parsed.data);
    parts.push(placed.part);
    for (const note of placed.notes) notes.push({ ...note, path: [...where, ...note.path] });
  });
  return { parts, notes };
}
