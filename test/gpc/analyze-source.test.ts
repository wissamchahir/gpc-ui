import assert from "node:assert/strict";
import { test } from "node:test";
import { compile } from "../../src/simulator/index.ts";
import { diagnose, listCodes, wrapInMain } from "../simulator/boot.ts";
import { requireValue } from "../require-value.ts";

type DiagnosticCase = readonly [code: string, description: string, source: string];

const ERRORS: readonly DiagnosticCase[] = [
  ["GPC4002", "undefined identifier", wrapInMain("int_missing = 1;")],
  ["GPC4000", "duplicate variable", "int a; int a; main { a = 1; }"],
  ["GPC4000", "duplicate function", "function f() { } function f() { } main { f(); }"],
  ["GPC4001", "variable named like a built-in constant", "int PS5_CROSS; main { }"],
  ["GPC4001", "function named like a built-in function", "function set_val(a) { } main { }"],
  ["GPC4001", "define clashing with a variable", "int a; define a = 3; main { a = 1; }"],
  ["GPC4025", "function named min", "function min(a, b) { return a; } main { }"],
  ["GPC4003", "declaration inside a block", "main { int x; }"],
  ["GPC4013", "declaration in a for initializer", "main { for (int i = 0; i < 3; i++) { } }"],
  ["GPC5130", "wrong argument count for a built-in", wrapInMain("set_val(PS5_CROSS);")],
  ["GPC5130", "too many arguments for a built-in", wrapInMain("cls_oled(0, 1);")],
  [
    "GPC4011",
    "wrong argument count for a user function",
    "function f(a) { return a; } int r; main { r = f(1, 2); }",
  ],
  ["GPC5125", "mixed returns", "function f(a) { if (a) return; return 1; } main { f(1); }"],
  ["GPC5135", "built-in return value ignored", wrapInMain("get_ival(PS5_CROSS);")],
  ["GPC5134", "void built-in used as a value", "int r; main { r = cls_oled(0); }"],
  ["GPC5133", "wait outside a combo", wrapInMain("wait(10);")],
  ["GPC4010", "wait inside a nested block of a combo", "main { } combo C { if (1) { wait(10); } }"],
  ["GPC4010", "call outside a combo", "combo A { wait(1); } main { call(A); }"],
  ["GPC2113", "case body without braces", "int a; main { switch (a) { case 1: a = 2; } }"],
  [
    "GPC4018",
    "const rows of unequal length",
    "const uint8 T[][] = { { 1, 2 }, { 3 } }; int r; main { r = T[0][0]; }",
  ],
  ["GPC4021", "const index out of range", "const uint8 T[] = { 1, 2 }; int r; main { r = T[2]; }"],
  ["GPC4020", "negative const index", "const uint8 T[] = { 1, 2 }; int r; main { r = T[-1]; }"],
  ["GPC4021", "runtime array index out of range", "int a[3]; main { a[3] = 1; }"],
  [
    "GPC4031",
    "single bracket on a 2-D const",
    "const uint8 T[][] = { { 1, 2 } }; int r; main { r = T[0]; }",
  ],
  ["GPC5153", "literal argument out of range", wrapInMain("pixel_oled(200, 0, 1);")],
  ["GPC5153", "color not in the allowed set", wrapInMain("cls_oled(2);")],
  ["GPC5153", "font not in the allowed set", wrapInMain("puts_oled(0, 0, 3, 1, 1);")],
  ["GPC5143", "too many variable slots", "int a[1021]; main { a[0] = 1; }"],
  ["GPC5143", "slots exceeded by several arrays", "int a[600]; int b[500]; main { a[0] = b[0]; }"],
  ["GPC5128", "undefined function", wrapInMain("nothing_here();")],
  ["GPC5129", "undefined combo", wrapInMain("combo_run(Nope);")],
  ["GPC4007", "assignment to a define", "define D = 1; main { D = 2; }"],
  ["GPC4007", "assignment to a const array element", "const uint8 T[] = { 1 }; main { T[0] = 2; }"],
  ["GPC4005", "return outside a function", wrapInMain("return;")],
  ["GPC5104", "break outside a loop", wrapInMain("break;")],
  ["GPC5105", "continue outside a loop", wrapInMain("continue;")],
  ["GPC5145", "expression with no effect", "int a; main { a == 3; }"],
  ["GPC4032", "conditional as a statement", "int a; main { a ? 1 : 2; }"],
  ["GPC4026", "never-ending do-while", "int a; main { do { a++; } while (1); }"],
  ["GPC4027", "never-ending while", "int a; main { while (1) { a++; } }"],
  ["GPC4028", "never-ending for", "int a; main { for (;;) { a++; } }"],
  ["GPC4015", "combo that calls itself", "main { combo_run(A); } combo A { call(A); }"],
  [
    "GPC4016",
    "mutual combo recursion",
    "main { combo_run(A); } combo A { call(B); } combo B { call(A); }",
  ],
  [
    "GPC5139",
    "duplicate case value",
    "int a; main { switch (a) { case 1: { break; } case 1: { break; } } }",
  ],
  [
    "GPC5138",
    "non-constant case value",
    "int a; int b; main { switch (a) { case b: { break; } } }",
  ],
  ["GPC4029", "string in a define", 'define S = "x"; main { }'],
  [
    "GPC5116",
    "bad image data",
    "const image I = { 8, 8, 1, 2 }; main { image_oled(0, 0, 1, 0, addr(I)); }",
  ],
  [
    "GPC4019",
    "ps5adt with the wrong length",
    "const ps5adt P = { 1, 2, 3 }; main { adt_setx(PS5_R2, addr(P)); }",
  ],
  [
    "GPC5114",
    "const value out of range for its type",
    "const uint8 T[] = { 256 }; int r; main { r = T[0]; }",
  ],
  ["GPC5126", "addr of a variable", "int a; int r; main { r = addr(a); }"],
  ["GPC5131", "set_bit on a non-variable", "main { set_bit(5, 1); }"],
  ["GPC2130", "size inside const brackets", "const uint8 T[2] = { 1, 2 }; main { }"],
  ["GPC4004", "function used as a value", "int r; function f() { return 1; } main { r = f; }"],
  ["GPC4017", "empty const array", "const uint8 T[] = { }; main { }"],
  ["GPC5103", "array size not constant", "int n; int a[n]; main { }"],
  ["GPC5102", "define that is not constant", "int n; define D = n; int r; main { r = D; }"],
  ["GPC1113", "decimal out of range", "int r; main { r = 3000000000; }"],
  ["GPC1100", "unterminated block comment", "main { } /* never closed"],
  ["GPC1103", "unterminated string", 'const string S = "abc\n; main { }'],
  ["GPC1105", "unrecognized escape", 'const string S = "a\\qb"; main { }'],
  ["GPC4009", "combo argument that is not a combo", "int a; main { combo_run(a); }"],
  ["GPC4000", "duplicate parameter", "function f(a, a) { } main { f(1, 2); }"],
  ["GPC5132", "negative wait", "main { } combo C { wait(-5); }"],
];

for (const [code, name, source] of ERRORS) {
  test(`${code}: ${name}`, () => {
    const found = listCodes("error", source);
    assert.ok(found.includes(code), `expected ${code}, got [${found.join(", ")}]`);
    assert.equal(compile(source).kind, "failed");
  });
}

const SYNTAX: readonly DiagnosticCase[] = [
  ["GPC2102", "missing expression", "int a; main { a = ; }"],
  ["GPC2104", "missing )", "int a; main { a = (1 + 2; }"],
  ["GPC2105", "missing ]", "int a[2]; main { a[1 = 2; }"],
  ["GPC2109", "semicolon expected, got )", "int a; main { a = 1) }"],
  ["GPC2100", "missing semicolon", "int a; main { a = 1 a = 2; }"],
  ["GPC2101", "trailing comma in enum", "enum { A, B, }; main { }"],
  ["GPC2101", "trailing comma in array", "const uint8 T[] = { 1, 2, }; main { }"],
  ["GPC2117", "conditional missing colon", "int a; main { a = 1 ? 2; }"],
  ["GPC2200", "if without parenthesis", "int a; main { if a { } }"],
  ["GPC2113", "main without brace", "main int"],
  ["GPC2103", "junk at top level", "banana;"],
  ["GPC2120", "block not closed", "main { if (1) { "],
];

for (const [code, name, source] of SYNTAX) {
  test(`${code}: ${name}`, () => {
    const found = listCodes("error", source);
    assert.ok(found.includes(code), `expected ${code}, got [${found.join(", ")}]`);
  });
}

const WARNINGS: readonly DiagnosticCase[] = [
  ["GPC6014", "assignment in condition", "int a; main { if (a = 1) { } }"],
  ["GPC6036", "recursion", "function f(n) { return f(n); } int r; main { r = f(1); }"],
  ["GPC3005", "unused function", "function unused() { } main { }"],
  [
    "GPC3009",
    "parameter shadows a global",
    "int a; function f(a) { return a; } int r; main { r = f(1); a = 1; }",
  ],
  ["GPC3006", "combo that is never run", "combo C { wait(10); } main { }"],
  ["GPC6010", "soft range exceeded", "main { set_val(PS5_RX, 500); }"],
  [
    "GPC6018",
    "case falls through",
    "int a; main { switch (a) { case 1: { a = 2; } case 2: { break; } } }",
  ],
  [
    "GPC3004",
    "unreachable code",
    "int a; function f() { return 1; a = 1; } int r; main { r = f(); }",
  ],
  ["GPC3012", "const array fits int8", "const int16 T[] = { 1, 2 }; int r; main { r = T[0]; }"],
  ["GPC3001", "int in a const array", "const int T[] = { 1, 2 }; int r; main { r = T[0]; }"],
  ["GPC6019", "unused variable", "int a; main { }"],
  ["GPC6020", "assigned but never read", "int a; main { a = 1; }"],
  ["GPC6021", "read but never assigned", "int a; int r; main { r = a; }"],
  ["GPC6022", "unused const array", "const uint8 T[] = { 1 }; main { }"],
  ["GPC6023", "unused parameter", "function f(a) { return 1; } int r; main { r = f(1); }"],
  ["GPC6037", "empty main", "main { }"],
  ["GPC6015", "constant division giving 0", "int r; main { r = 1 / 2; }"],
  ["GPC6017", "shift out of bounds", "int r; main { r = 1 << 40; }"],
  [
    "GPC9001",
    "set_pvar in a loop",
    "int i; main { for (i = 0; i < 2; i++) set_pvar(SPVAR_1, i); }",
  ],
  ["GPC6011", "deprecated printf", 'const string S = "x"; main { printf(0, 0, 0, 1, addr(S)); }'],
  ["GPC1002", "float literal rounded", "int r; main { r = 2.5; }"],
  ["GPC3011", "condition always true", "int r; main { if (1) { r = 1; } }"],
  ["GPC6024", "combo_restart in init", "init { combo_restart(C); } main { } combo C { wait(1); }"],
  ["GPC6031", "zero-size array", "int z[0]; int v; main { z[0] = 1; v = 2; }"],
  ["GPC3008", "combo running itself", "combo C { combo_run(C); wait(1); } main { combo_run(C); }"],
];

for (const [code, name, source] of WARNINGS) {
  test(`${code}: ${name}`, () => {
    const found = listCodes("warning", source);
    assert.ok(
      found.includes(code),
      `expected ${code}, got [${found.join(", ")}] (${JSON.stringify(diagnose(source))})`,
    );
  });
}

test("a variable named like a built-in function is only a warning", () => {
  const result = compile("int min; main { min = 1; }");
  assert.equal(result.kind, "compiled");
  assert.ok(
    result.diagnostics.some(
      (diagnostic) => diagnostic.code === "GPC4001" && diagnostic.severity === "warning",
    ),
  );
});

test("diagnostics carry 1-based line and column", () => {
  const result = compile("int a;\nmain {\n    zzz = 1;\n}");
  const diagnostic = result.diagnostics.find((candidate) => candidate.code === "GPC4002");
  assert.ok(diagnostic);
  assert.equal(diagnostic.line, 3);
  assert.equal(diagnostic.column, 5);
});

test("an undefined identifier suggests the closest name", () => {
  const result = compile("int speed;\nmain { sped = 100; speed = 1; }");
  assert.match(
    requireValue(result.diagnostics.find((diagnostic) => diagnostic.code === "GPC4002")).message,
    /Did you mean 'speed'/,
  );
});

test("exactly 1020 variable slots is allowed", () => {
  const result = compile("int a[1020]; main { a[0] = 1; }");
  assert.equal(result.kind, "compiled");
  assert.ok(!result.diagnostics.some((diagnostic) => diagnostic.code === "GPC5143"));
});

test("a clean script has no diagnostics at all", () => {
  const result = compile("int a; main { a = get_ival(PS5_CROSS); set_val(TRACE_1, a); }");
  assert.deepEqual(result.diagnostics, []);
  assert.equal(result.kind, "compiled");
});
