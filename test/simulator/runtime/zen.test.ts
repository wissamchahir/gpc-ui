import assert from "node:assert/strict";
import { test } from "node:test";
import { boot } from "../boot.ts";
import { runCycles } from "../boot.ts";
import { readNumberVariable } from "../../read-number-variable.ts";

function evaluateExpression(expression: string): number {
  const zen = runCycles(`\nint r;\nmain { r = ${expression}; }`);
  return readNumberVariable(zen, "r");
}

test("operator precedence follows the documented table", () => {
  assert.equal(evaluateExpression("2 + 3 * 4"), 14);
  assert.equal(evaluateExpression("(2 + 3) * 4"), 20);
  assert.equal(evaluateExpression("1 | 2 ^ 3 & 4"), 3);
  assert.equal(evaluateExpression("1 << 2 + 1"), 8);
  assert.equal(evaluateExpression("5 & 3 == 3"), 1);
  assert.equal(evaluateExpression("1 || 0 && 0"), 1);
  assert.equal(evaluateExpression("1 ^^ 1"), 0);
  assert.equal(evaluateExpression("0 ^^ 5"), 1);
  assert.equal(evaluateExpression("-3 * -3"), 9);
  assert.equal(evaluateExpression("!5 + 1"), 1);
  assert.equal(evaluateExpression("~0"), -1);
  assert.equal(evaluateExpression("10 - 4 - 3"), 3);
  assert.equal(evaluateExpression("1 ? 2 : 3 ? 4 : 5"), 2);
  assert.equal(evaluateExpression("0 ? 2 : 0 ? 4 : 5"), 5);
});

test("integers are 32-bit signed and wrap", () => {
  assert.equal(evaluateExpression("2147483647 + 1"), -2147483648);
  assert.equal(evaluateExpression("-2147483647 - 2"), 2147483647);
  assert.equal(evaluateExpression("65536 * 65536"), 0);
  assert.equal(evaluateExpression("46341 * 46341"), -2147479015);
  assert.equal(evaluateExpression("0xFFFFFFFF"), -1);
  assert.equal(evaluateExpression("0b1010"), 10);
  assert.equal(evaluateExpression("-7 / 2"), -3);
  assert.equal(evaluateExpression("-7 % 3"), -1);
  assert.equal(evaluateExpression("1 << 31"), -2147483648);
  assert.equal(evaluateExpression("-8 >> 1"), -4);
});

test("the ternary operator only evaluates the chosen branch", () => {
  const zen = runCycles(`
    int d; int r; int calls;
    function boom() { calls++; return 1; }
    main { r = d != 0 ? 100 / d : 7; r += (d == 0 ? 0 : boom()); }
  `);
  assert.equal(zen.readVariable("r"), 7);
  assert.equal(zen.readVariable("calls"), 0);
  assert.deepEqual(zen.warnings, []);
});

test("&& and || short-circuit", () => {
  const zen = runCycles(`
    int n; int r;
    function hit() { n++; return 1; }
    main { r = 0 && hit(); r = r || (1 || hit()); }
  `);
  assert.equal(zen.readVariable("n"), 0);
  assert.equal(zen.readVariable("r"), 1);
});

test("assignment, compound assignment, ++ and --", () => {
  const zen = runCycles(`
    int a = 10; int b; int c; int d; int e;
    main {
      a += 5; a -= 3; a *= 2; a /= 4; a %= 4;
      b = 6; b |= 1; b &= 5; b ^= 3; b <<= 2; b >>= 1;
      c = a++; d = ++a; e = d--;
    }
  `);
  assert.equal(zen.readVariable("a"), 4);
  assert.equal(zen.readVariable("b"), 12);
  assert.equal(zen.readVariable("c"), 2);
  assert.equal(zen.readVariable("d"), 3);
  assert.equal(zen.readVariable("e"), 4);
});

test("logical compound assignment", () => {
  const zen = runCycles("int a = 5; int b = 0; int c = 3; main { a &&= b; b ||= 7; c ^^= 3; }");
  assert.equal(zen.readVariable("a"), 0);
  assert.equal(zen.readVariable("b"), 1);
  assert.equal(zen.readVariable("c"), 0);
});

test("chained assignment is right to left", () => {
  const zen = runCycles("int a; int b; main { a = b = 5; }");
  assert.deepEqual([zen.readVariable("a"), zen.readVariable("b")], [5, 5]);
});

test("runtime arrays start at zero, are global, and report out of bounds without crashing", () => {
  const zen = runCycles(`
    int a[4]; int i; int r;
    main { for (i = 0; i < 4; i++) a[i] = i * i; r = a[3]; i = 9; a[i] = 1; r += a[i]; }
  `);
  assert.deepEqual(zen.readVariable("a"), [0, 1, 4, 9]);
  assert.equal(zen.readVariable("r"), 9);
  assert.ok(zen.warnings.some((warning) => /out of bounds/.test(warning.message)));
});

test("const arrays, 2-D tables and sizeof", () => {
  const zen = runCycles(`
    const int8 A[] = { 1, -2, 3 };
    const uint16 T[][] = { { 1, 2, 3 }, { 40000, 5, 6 } };
    const int32 BIG[] = { 100000, -100000 };
    define N = sizeof(A);
    int r1; int r2; int r3; int r4; int r5; int r6;
    main { r1 = A[1]; r2 = T[1][0]; r3 = BIG[1]; r4 = N; r5 = sizeof(T); r6 = sizeof(int16); }
  `);
  assert.deepEqual(
    ["r1", "r2", "r3", "r4", "r5", "r6"].map((name) => zen.readVariable(name)),
    [-2, 40000, -100000, 3, 2, 2],
  );
});

test("define, enum with explicit values, and constant expressions", () => {
  const zen = runCycles(`
    define BASE = 10;
    define TWICE = BASE * 2;
    enum { A, B = 5, C, D = TWICE, E };
    int r[5];
    main { r[0] = A; r[1] = B; r[2] = C; r[3] = D; r[4] = E; }
  `);
  assert.deepEqual(zen.readVariable("r"), [0, 5, 6, 20, 21]);
});

test("defines can be used before they are declared", () => {
  const zen = runCycles("int r[LATER]; define LATER = 3; main { r[2] = LATER; }");
  assert.deepEqual(zen.readVariable("r"), [0, 0, 3]);
});

test("scalar initializers and several variables in one declaration", () => {
  const zen = runCycles("int a = 5, b, c = -1; main { b = a + c; }");
  assert.deepEqual(
    [zen.readVariable("a"), zen.readVariable("b"), zen.readVariable("c")],
    [5, 4, -1],
  );
});

test("strings: print takes const string addresses, array elements and addr()", () => {
  const zen = boot(`
    const string ONE = "One";
    const string NAMES[] = { "Alpha", "Beta" };
    int i = 1;
    main { cls_oled(OLED_BLACK); print(0, 0, OLED_FONT_SMALL, OLED_WHITE, addr(ONE)); print(0, 12, OLED_FONT_SMALL, OLED_WHITE, NAMES[i]); print(0, 24, OLED_FONT_SMALL, OLED_WHITE, addr(NAMES[0])); }
  `);
  zen.step();
  assert.deepEqual(zen.readScreenText(), ["One", "Beta", "Alpha"]);
});

test("switch picks a case, supports default, break and fallthrough", () => {
  const zen = runCycles(`
    int r[4]; int i;
    main {
      for (i = 0; i < 4; i++) {
        switch (i) {
          case 0: { r[i] = 10; break; }
          case 1: { r[i] = 20; }
          case 2: { r[i] += 5; break; }
          default: { r[i] = 99; }
        }
      }
    }
  `);
  assert.deepEqual(zen.readVariable("r"), [10, 25, 5, 99]);
});

test("switch matches folded case values", () => {
  const zen = runCycles(`
    define WIDTH = sizeof(TABLE);
    enum { FIRST = WIDTH, SECOND };
    const uint8 TABLE[] = { 10, 20 };
    int results[5]; int index;
    function choose(subject) {
      switch (subject) {
        default: { return 99; }
        case 0 && get_val(PS5_CROSS): { return 10; }
        case 1 ? sizeof(uint8) : 1 / 0: { return 20; }
        case FIRST: { return 30; }
        case 2147483647 + 1 - SECOND: { return 40; }
      }
    }
    main {
      for (index = 0; index < 4; index++) results[index] = choose(index);
      results[4] = choose(2147483645);
    }
  `);
  assert.deepEqual(zen.readVariable("results"), [10, 20, 30, 99, 40]);
  assert.deepEqual(zen.warnings, []);
});

test("loops: while, do-while, for, break and continue", () => {
  const zen = runCycles(`
    int w; int d; int f; int s; int i;
    main {
      while (w < 5) { w++; }
      do { d++; } while (d < 0);
      for (i = 0; i < 10; i++) { if (i == 7) break; if (i % 2) continue; f++; s += i; }
    }
  `);
  assert.deepEqual(
    [zen.readVariable("w"), zen.readVariable("d"), zen.readVariable("f"), zen.readVariable("s")],
    [5, 1, 4, 12],
  );
});

test("functions: parameters are local, return values, recursion, missing return gives 0", () => {
  const zen = runCycles(`
    int g = 100; int r1; int r2; int r3; int r4;
    function add(a, b) { a = a + b; return a; }
    function fact(n) { if (n <= 1) return 1; return n * fact(n - 1); }
    function nothing() { g = g + 1; }
    function bare(x) { if (x) return 5; }
    main { r1 = add(2, 3); r2 = fact(5); r3 = nothing(); r4 = bare(0) + g; }
  `);
  assert.deepEqual(
    [
      zen.readVariable("r1"),
      zen.readVariable("r2"),
      zen.readVariable("r3"),
      zen.readVariable("r4"),
    ],
    [5, 120, 0, 101],
  );
});

test("functions may be defined after use and see globals", () => {
  const zen = runCycles(
    "int g = 4; int r; main { r = later(3); } function later(x) { return x * g; }",
  );
  assert.equal(zen.readVariable("r"), 12);
});

test("several init and main sections run merged in source order", () => {
  const zen = runCycles(
    `
    int log[6]; int n;
    init { log[n++] = 1; }
    main { log[n++] = 2; }
    init { log[n++] = 3; }
    main { log[n++] = 4; }
  `,
    2,
  );
  assert.deepEqual(zen.readVariable("log"), [1, 3, 2, 4, 2, 4]);
});

test("combos with wait run after main and step through time", () => {
  const zen = boot(`
    int trace;
    main { if (event_press(PS5_CROSS)) combo_run(Pulse); trace = combo_running(Pulse); }
    combo Pulse {
      set_val(PS5_SQUARE, 100);
      wait(30);
      set_val(PS5_TRIANGLE, 100);
      wait(20);
    }
  `);
  zen.press("PS5_CROSS");
  const seen: number[][] = [];
  for (let index = 0; index < 7; index++) {
    zen.step();
    seen.push([zen.readOutput("PS5_SQUARE"), zen.readOutput("PS5_TRIANGLE")]);
  }
  assert.deepEqual(seen, [
    [100, 0],
    [100, 0],
    [100, 0],
    [0, 100],
    [0, 100],
    [0, 0],
    [0, 0],
  ]);
  assert.equal(zen.readVariable("trace"), 0);
});

test("call() runs another combo as a subroutine, and fcombo works the same", () => {
  const zen = boot(`
    main { if (event_press(PS5_CROSS)) combo_run(Parent); }
    combo Parent { set_val(PS5_UP, 100); wait(20); call(Child); set_val(PS5_DOWN, 100); wait(20); }
    fcombo Child { set_val(PS5_LEFT, 100); wait(20); }
  `);
  zen.press("PS5_CROSS");
  const seen: number[][] = [];
  for (let index = 0; index < 7; index++) {
    zen.step();
    seen.push(["PS5_UP", "PS5_LEFT", "PS5_DOWN"].map((name) => zen.readOutput(name)));
  }
  assert.deepEqual(seen, [
    [100, 0, 0],
    [100, 0, 0],
    [0, 100, 0],
    [0, 100, 0],
    [0, 0, 100],
    [0, 0, 100],
    [0, 0, 0],
  ]);
});

test("combo_stop, combo_restart, combo_suspend and combo_resume", () => {
  const zen = boot(`
    int running; int suspended; int step;
    main {
      if (event_press(PS5_CROSS)) combo_run(C);
      if (event_press(PS5_CIRCLE)) combo_stop(C);
      if (event_press(PS5_SQUARE)) combo_suspend(C);
      if (event_press(PS5_TRIANGLE)) combo_resume(C);
      if (event_press(PS5_UP)) combo_restart(C);
      running = combo_running(C); suspended = combo_suspended(C); step = combo_current_step(C);
    }
    combo C { set_val(PS5_R2, 100); wait(100); set_val(PS5_R2, 50); wait(100); }
  `);
  zen.tap("PS5_CROSS", 10);
  assert.equal(zen.readVariable("running"), 1);
  zen.run(100);
  assert.equal(zen.readVariable("step"), 1);
  zen.tap("PS5_SQUARE", 10);
  assert.equal(zen.readVariable("suspended"), 1);
  zen.run(500);
  assert.equal(zen.readVariable("running"), 1);
  assert.equal(zen.readOutput("PS5_R2"), 0);
  zen.tap("PS5_TRIANGLE", 10);
  assert.equal(zen.readVariable("suspended"), 0);
  zen.tap("PS5_CIRCLE", 10);
  assert.equal(zen.readVariable("running"), 0);
  zen.tap("PS5_UP", 10);
  assert.equal(zen.readVariable("running"), 1);
  assert.equal(zen.readVariable("step"), 0);
});

test("remap and unmap apply after main and combos", () => {
  const zen = boot(`
    remap PS5_CROSS -> PS5_CIRCLE;
    unmap PS5_TRIANGLE;
    int seen;
    main { seen = get_val(PS5_CROSS); }
  `);
  zen.press("PS5_CROSS");
  zen.press("PS5_TRIANGLE");
  zen.step();
  assert.equal(zen.readVariable("seen"), 100);
  assert.equal(zen.readOutput("PS5_CROSS"), 0);
  assert.equal(zen.readOutput("PS5_CIRCLE"), 100);
  assert.equal(zen.readOutput("PS5_TRIANGLE"), 0);
});

test("a runaway loop is reported as a warning and the machine keeps going", () => {
  const zen = boot("int n; int k; main { k++; while (n >= 0) { n = (n + 1) % 1000; } }");
  zen.step();
  zen.step();
  assert.ok(zen.warnings.some((warning) => /Too many loop iterations/.test(warning.message)));
  assert.equal(zen.readVariable("k"), 2);
});

test("data section readers and trig built-ins", () => {
  const zen = runCycles(`
    data(0xFF, 0x7F, 0x34, 0x12);
    int r[5];
    main { r[0] = dint8(0); r[1] = duint8(0); r[2] = dint16(2); r[3] = sin(30); r[4] = cos(60); }
  `);
  assert.deepEqual(zen.readVariable("r"), [-1, 255, 0x1234, 5000, 5000]);
});

test("time advances only through step and run", () => {
  const zen = boot("int t; main { t = t + get_rtime(); }");
  zen.run(100);
  assert.equal(zen.readVariable("t"), 100);
  zen.step();
  assert.equal(zen.readVariable("t"), 110);
});
