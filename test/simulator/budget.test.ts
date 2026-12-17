import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createBudgetLines,
  measureSourceBytecode,
  estimateBudget,
  findOverBudgetReason,
  ZEN_LIMITS,
} from "../../src/simulator/budget.ts";
import { compile } from "../../src/simulator/index.ts";
import { runCycles } from "./boot.ts";

const PROGRAM_DECLARATIONS =
  'int a, b, c;\nint arr[10];\nconst int8 k8[] = { 1, 2, 3 };\nconst int16 k16[] = { 1000, 2000, 3000 };\nconst string ss[] = { "AB", "CDE" };\n';
const buildProgram = (body: string, extra = "") =>
  `${PROGRAM_DECLARATIONS}${extra}main {\n a = get_val(PS5_R2) + k8[a] + k16[a] + arr[a];\n c = get_val(PS5_L2);\n printf(0, 0, OLED_FONT_SMALL, OLED_WHITE, ss[a]);\n${body}\n}\n`;

function measureBytecode(source: string): number {
  const size = measureSourceBytecode(source);
  assert.ok(size !== null, "The budget fixture must compile");
  return size;
}

function measureBudget(source: string) {
  const budget = estimateBudget(source);
  assert.ok(budget, "The budget fixture must compile");
  return budget;
}

const BYTECODE_TOLERANCE = 1;
const TABLE_TOLERANCE = 2;
const MEASURED: readonly (readonly [string, string, number, string?])[] = [
  ["a small number", "b = 1;", 5],
  ["a 16-bit number", "b = 1000;", 6],
  ["a 32-bit number", "b = 100000;", 8],
  ["a variable", "b = c;", 6],
  ["an operator", "b = c + a;", 10],
  ["a folded constant", "b = -1;", 5],
  ["x += 1", "b += 1;", 9],
  ["x++", "b++;", 3],
  ["an array at a fixed place", "arr[2] = 1;", 5],
  ["an array at a worked-out place", "arr[a] = 1;", 8],
  ["an int8 const array", "b = k8[a];", 7],
  ["an int16 const array", "b = k16[a];", 11],
  ["a const array at a fixed place folds to its value", "b = k16[1];", 6],
  ["if", "if (a) b = 1;", 11],
  ["if and else", "if (a) b = 1; else b = 2;", 19],
  ["if (x == 0) tests !x", "if (a == 0) b = 1;", 12],
  ["a condition the compiler works out", "if (98 == 71565) b = 1; else b = 2;", 5],
  ["while", "while (a) { b = 1; break; }", 17],
  ["for", "for (a = 0; a < 3; a++) { b = 1; }", 25],
  [
    "switch with two cases",
    "switch (a) { case 0: { b = 1; break; } case 1: { b = 1; break; } }",
    29,
  ],
  ["a ternary", "b = a ? 1 : 2;", 16],
  ["set_val", "set_val(PS5_R2, a);", 6],
  ["clamp", "b = clamp(a, 0, 10);", 11],
  ["a rectangle", "rect_oled(0, 0, 10, 10, TRUE, OLED_WHITE);", 10],
  ["a function and its call", "b = g(a);", 25, "function g(x) { x = x + 1; return x; }\n"],
  ["a function nobody calls costs nothing", "", 0, "function g(x) { x = x + 1; return x; }\n"],
  [
    "a combo and combo_run",
    "combo_run(cb);",
    77,
    "combo cb { set_val(PS5_R2, 100); wait(100); }\n",
  ],
];

for (const [operation, body, bytes, extra] of MEASURED) {
  test(`budget: ${operation} costs ${bytes} bytes, as Cronus's compiler measured`, () => {
    const before = measureBytecode(buildProgram(""));
    const after = measureBytecode(buildProgram(body, extra));
    assert.ok(
      Math.abs(after - before - bytes) <= BYTECODE_TOLERANCE,
      `estimated ${after - before}`,
    );
  });
}

test("budget: strings and images in an array read at a worked-out place cost their table, measured", () => {
  const makeStringTable = (count: number, read: string) =>
    `int b;\nconst string s[] = { ${Array.from({ length: count }, (_, index) => `"${String.fromCharCode("A".charCodeAt(0) + index)}xy"`).join(", ")} };\nmain {\n b = get_val(PS5_R2);\n printf(0, 0, OLED_FONT_SMALL, OLED_WHITE, s[${read}]);\n}\n`;
  for (const [count, expectedIncrease] of [
    [1, 24],
    [4, 45],
    [8, 43],
    [16, 51],
  ] as const) {
    assert.ok(
      Math.abs(
        measureBytecode(makeStringTable(count, "b")) -
          measureBytecode(makeStringTable(count, "0")) -
          expectedIncrease,
      ) <= TABLE_TOLERANCE,
      `${count} strings`,
    );
  }
});

test("budget: variables are the simulator's slots plus 3 for each combo that runs, measured", () => {
  const source = buildProgram(
    "combo_run(cb);",
    "combo cb { wait(10); }\ncombo unused { wait(10); }\nint big[40];\n",
  );
  const result = compile(source);
  assert.equal(result.kind, "compiled");
  assert.equal(result.program.memorySize, 53);
  assert.equal(measureBudget(source).variables, 56);
});

test("budget: the stack is the variables plus the deepest chain of calls, measured", () => {
  const deep = buildProgram(
    "b = f3(a, b, c);",
    "function f1(x) { return x; }\nfunction f2(x, y) { return f1(x) + y; }\nfunction f3(x, y, z) { return f2(x, y) + z; }\n",
  );
  const { variables, stack } = measureBudget(deep);
  assert.deepEqual([variables, stack], [13, 26]);
});

test("budget: a part above 90% of its limit warns", () => {
  const lines = createBudgetLines({ bytecode: 60000, variables: 100, stack: 1000 });
  assert.deepEqual(
    lines.map((line) => [line.part, line.maximum, line.isWarning]),
    [
      ["bytecode", 65519, true],
      ["variables", 1020, false],
      ["stack", 1024, true],
    ],
  );
  assert.equal(ZEN_LIMITS.variables, 1020);
});

test("budget: over 100% of any limit the script is too big, and the reason names each part over", () => {
  assert.equal(
    findOverBudgetReason({ bytecode: 65519, variables: 1020, stack: 1024 }),
    null,
    "at the limit it still fits",
  );
  assert.equal(
    findOverBudgetReason({ bytecode: 60000, variables: 1000, stack: 1000 }),
    null,
    "near the limit only warns",
  );
  const reasonForOnePart = findOverBudgetReason({ bytecode: 70000, variables: 100, stack: 100 });
  assert.ok(reasonForOnePart);
  assert.match(
    reasonForOnePart,
    /^Too big for the Zen: the bytecode is at about 107% \(70,000 of 65,519\)\. .*take out rows/,
  );
  const reasonForTwoParts = findOverBudgetReason({ bytecode: 100, variables: 1100, stack: 1200 });
  assert.ok(reasonForTwoParts);
  assert.match(
    reasonForTwoParts,
    /the variables is at about 108% \(1,100 of 1,020\) and the stack is at about 117%/,
  );
  assert.doesNotMatch(reasonForTwoParts, /bytecode/);
});

test("budget: a real script with too much bytecode is too big, and a small one fits", () => {
  const script = `const int32 big[] = { ${Array(18000).fill(100000).join(", ")} };\nint a;\nmain { a = big[a]; }\n`;
  const budget = measureBudget(script);
  assert.ok(budget.bytecode > ZEN_LIMITS.bytecode, `${budget.bytecode}`);
  const reason = findOverBudgetReason(budget);
  assert.ok(reason);
  assert.match(reason, /^Too big for the Zen: the bytecode is at about 1\d\d%/);
  assert.equal(findOverBudgetReason(measureBudget("int a;\nmain { a = 1; }\n")), null);
});

test("addressing a shared image by index draws the right record for less than a direct lookup", () => {
  const draw = (image: string) => `
    const image pictures[] = {{2, 1, 128}, {3, 2, 84}};
    int index;
    main {
      for (index = 0; index < 2; index++)
        image_oled(index * 2, 0, OLED_WHITE, TRUE, ${image});
    }
  `;
  const addressed = draw("addr(pictures[index])");
  const direct = draw("pictures[index]");
  const zen = runCycles(addressed);
  assert.deepEqual(zen.warnings, []);
  assert.deepEqual(
    zen.display
      .readAscii()
      .split("\n")
      .slice(0, 2)
      .map((row) => row.slice(0, 5)),
    ["#..#.", "..#.#"],
  );
  assert.deepEqual(zen.oled, runCycles(direct).oled);
  assert.ok(measureBytecode(addressed) < measureBytecode(direct));
});

test("printing indexed strings costs less than copying the same characters into the OLED buffer", () => {
  const strings = `
    const string words[] = {"AB", "CDE"};
    int index;
    main {
      for (index = 0; index < 2; index++)
        print(0, index * OLED_FONT_SMALL_HEIGHT, OLED_FONT_SMALL, OLED_WHITE, addr(words[index]));
    }
  `;
  const characters = `
    const uint8 letters[] = {65, 66, 0, 67, 68, 69, 0};
    int index, offset, length;
    main {
      offset = 0;
      for (index = 0; index < 2; index++) {
        length = 0;
        while (letters[offset]) {
          length++;
          putc_oled(length, letters[offset]);
          offset++;
        }
        offset++;
        puts_oled(0, index * OLED_FONT_SMALL_HEIGHT, OLED_FONT_SMALL, length, OLED_WHITE);
      }
    }
  `;
  const printed = runCycles(strings);
  const copied = runCycles(characters);
  assert.deepEqual(printed.warnings, []);
  assert.deepEqual(copied.warnings, []);
  assert.deepEqual(printed.display.readSortedText(), ["AB", "CDE"]);
  assert.deepEqual(printed.oled, copied.oled);
  assert.ok(measureBytecode(strings) < measureBytecode(characters));
});
