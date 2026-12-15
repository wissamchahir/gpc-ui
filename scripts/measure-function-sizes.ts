import { readFileSync } from "node:fs";
import { analyze } from "../src/gpc/analysis/analyze.ts";
import { Diagnostics } from "../src/gpc/diagnostics.ts";
import { measureProgramBytecode } from "../src/simulator/budget.ts";
import { lex } from "../src/gpc/lexer/lex.ts";
import { parse } from "../src/gpc/parser/parse.ts";

const BYTE_COUNT_WIDTH = 5;

const sourcePath = process.argv[2];
if (sourcePath === undefined) throw new Error("Missing source path argument.");
const diagnostics = new Diagnostics();
const declarations = parse(lex(readFileSync(sourcePath, "utf8"), diagnostics), diagnostics);
if (!declarations) throw new Error(`Cannot parse ${sourcePath}.`);
const analysis = analyze(declarations, diagnostics);
const parts: [string, number][] = [];
const total = measureProgramBytecode(declarations, analysis.pool, (name, bytes) =>
  parts.push([name, bytes]),
);
console.log("sum", total);
for (const [name, bytes] of parts.sort((left, right) => right[1] - left[1]))
  console.log(String(bytes).padStart(BYTE_COUNT_WIDTH), name);
