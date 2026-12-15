import assert from "node:assert/strict";
import type { Zen } from "../src/simulator/index.ts";

export function readNumberVariable(zen: Zen, name: string): number {
  const value = zen.readVariable(name);
  assert.ok(typeof value === "number", `expected a scalar variable named ${name}`);
  return value;
}
