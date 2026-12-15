import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { buildOptionsJson } from "../../src/generator/options/catalog.ts";

writeFileSync(
  resolve(import.meta.dirname, "../../src/generator/options/catalog.json"),
  buildOptionsJson(),
);
