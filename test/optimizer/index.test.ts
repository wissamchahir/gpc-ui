import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { generateUnoptimized } from "../../src/generator/generate/unoptimized.ts";
import { findDeadCode, strip, stripOnce, stripSmallest } from "../../src/optimizer/index.ts";
import { compile } from "../../src/simulator/index.ts";
import { estimateBudget } from "../../src/simulator/budget.ts";
import { boot } from "../simulator/boot.ts";
import { play } from "../generator/zen-input.ts";
import { requireValue } from "../require-value.ts";

const fixturesDirectory = new URL("../fixtures/optimizer/", import.meta.url);
const edgeDirectory = new URL("edge/", fixturesDirectory);
const menuDirectory = new URL("menus/", fixturesDirectory);
const edgeFiles: readonly string[] = readdirSync(edgeDirectory, {
  recursive: true,
  encoding: "utf8",
})
  .filter((name) => name.endsWith(".gpc"))
  .sort();
const menuFiles: readonly string[] = readdirSync(menuDirectory)
  .filter((name) => name.endsWith(".json"))
  .sort();

function readEdgeScript(name: string) {
  return readFileSync(new URL(name, edgeDirectory), "utf8");
}

function findCompileErrors(source: string) {
  return compile(source).diagnostics.filter((diagnostic) => diagnostic.severity === "error");
}

function assertSameBehavior(original: string, stripped: string) {
  const run = (script: string) => {
    const zen = boot(script);
    const frames = play(zen, ["PS5_CROSS", "PS5_DOWN", "PS5_RIGHT", "PS5_CIRCLE"]);
    return { frames, outputs: zen.outputValues, storage: zen.storage, writes: zen.pvarWrites };
  };
  assert.deepEqual(run(stripped), run(original));
}

const SCRIPT_WITH_DEAD_CODE = [
  "define UNUSED = 3;",
  "const uint8 TABLE[] = {1, 2};",
  "int never_read;",
  "int used;",
  "function orphan() { used = 1; }",
  "function helper() { return 2; }",
  "main { never_read = 4; used = helper(); set_val(PS5_CROSS, used); }",
].join("\n");

test("the dead code checker reports a planted unused define, table, variable and function", () => {
  const found = findDeadCode(SCRIPT_WITH_DEAD_CODE);
  for (const expected of [
    "define UNUSED",
    "const TABLE",
    "variable never_read",
    "function orphan",
  ]) {
    assert.ok(
      found.some((problem) => problem.includes(expected)),
      `missed ${expected}: ${found.join("; ")}`,
    );
  }
});

test("stripping removes every planted piece of dead code", () => {
  assert.deepEqual(findDeadCode(strip(SCRIPT_WITH_DEAD_CODE)), []);
});

for (const name of edgeFiles) {
  test(`edge script ${name} behaves the same after stripping`, () => {
    const original = readEdgeScript(name);
    assertSameBehavior(original, strip(original));
  });
}

test("an if whose body folds away leaves no bare expression after its pure condition is inlined", () => {
  const original = readEdgeScript("pure-condition.gpc");
  for (const stripped of [stripOnce(original), stripSmallest(original)]) {
    assert.deepEqual(findCompileErrors(stripped), []);
  }
});

for (const name of ["table-tests.gpc", "branch-facts.gpc"]) {
  test(`edge script ${name} behaves the same after the smallest strip, and gets smaller than the plain one`, () => {
    const original = readEdgeScript(name);
    const smallest = stripSmallest(original);
    assert.deepEqual(findCompileErrors(smallest), []);
    assertSameBehavior(original, smallest);
    assert.ok(
      requireValue(estimateBudget(smallest)).bytecode <=
        requireValue(estimateBudget(strip(original))).bytecode,
      `${name}: the smallest strip is no bigger than the plain one`,
    );
  });
}

for (const name of menuFiles) {
  test(`the generator's script for ${name} behaves the same after stripping`, () => {
    const original = generateUnoptimized(
      JSON.parse(readFileSync(new URL(name, menuDirectory), "utf8")),
    );
    assertSameBehavior(original, strip(original));
  });
}

test("a test of a counting table against a value it never holds drops its branch instead of reading a negative index", () => {
  const original = [
    "define KIND_SWITCH = 0;",
    "const uint8 KIND[] = {2, 3};",
    "int setting[2];",
    "int item;",
    "main {",
    "  item = get_val(PS5_UP) > 0;",
    "  if (KIND[item] == KIND_SWITCH) setting[item] = !setting[item];",
    "  set_val(PS5_CROSS, setting[0] + KIND[item]);",
    "}",
  ].join("\n");
  for (const stripped of [stripOnce(original), stripSmallest(original)]) {
    assert.deepEqual(findCompileErrors(stripped), []);
    assert.doesNotMatch(stripped, /-2/);
    assertSameBehavior(original, stripped);
  }
});

test("a paged submenu with only choices strips in one pass, with no negative setting index", () => {
  const raw = generateUnoptimized({
    name: "P",
    status: false,
    save: false,
    menu: {
      title: "MODS",
      items: [
        {
          menu: "Mods",
          paged: true,
          items: [{ choice: "N", id: "n", options: ["x", "y"] }],
        },
      ],
    },
  }).replace(/define PAGED_(SWITCHES|CHOICES|NUMBERS) = 0;/g, "define PAGED_$1 = 1;");
  assert.deepEqual(findCompileErrors(stripOnce(raw)), []);
});

test("a negated nonzero table cannot leave a negative setting index", () => {
  const source = `
    const uint8 KIND[] = {2, 3};
    int setting[2];
    int item;
    main {
      item = get_val(PS5_UP) > 0;
      if (!KIND[item] && !item) setting[item - 1] = !setting[item - 1];
      set_val(PS5_CROSS, setting[0] + KIND[item]);
    }`;
  for (const result of [stripOnce(source), stripSmallest(source)]) {
    assert.doesNotMatch(result, /setting\[-1\]/);
    assertSameBehavior(source, result);
  }
});

test("a radio choice beside a switch compiles without a full optimizer search", () => {
  for (const mark of ["filled", "check", "highlight"] as const) {
    const raw = generateUnoptimized({
      name: "Rows",
      status: false,
      save: false,
      menu: {
        title: "MENU",
        items: [
          { choice: "Mode", id: "mode", look: "radio", mark, options: ["A", "B", "C"] },
          { switch: "Aim", id: "aim" },
        ],
      },
    });
    const stripped = stripOnce(raw);
    assert.deepEqual(findCompileErrors(stripped), [], mark);
    assertSameBehavior(raw, stripped);
  }
});
