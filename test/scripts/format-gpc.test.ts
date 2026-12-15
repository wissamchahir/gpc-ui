import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { formatGpc, listTrackedScripts, readFormatOptions } from "../../scripts/format-gpc.ts";
import { Diagnostics } from "../../src/gpc/diagnostics.ts";
import { lex } from "../../src/gpc/lexer/lex.ts";

const root = new URL("../", import.meta.url);
const options = readFormatOptions(root);

const lexTokens = (source: string) =>
  lex(source, new Diagnostics()).map(({ kind, text, value, stringValue }) => ({
    kind,
    text,
    value,
    stringValue,
  }));

for (const path of listTrackedScripts(root)) {
  test(`formatting ${path} keeps every token and is stable`, () => {
    const source = readFileSync(new URL(path, root), "utf8");
    const formatted = formatGpc(source, options);
    assert.deepEqual(lexTokens(formatted), lexTokens(source));
    assert.equal(formatGpc(formatted, options), formatted);
  });
}

test("formatting applies the house style", () => {
  const source = [
    "int a,b;",
    "",
    "",
    "main {",
    '    if(a>1){b=-a;print(0,0,0,1,"x\\"y");}else b++ ;',
    "    while (a) a--;",
    "}",
    "",
  ].join("\n");
  const expected = [
    "int a, b;",
    "",
    "main {",
    "  if (a > 1) {",
    "    b = -a;",
    '    print(0, 0, 0, 1, "x\\"y");',
    "  } else b++;",
    "  while (a) a--;",
    "}",
    "",
  ].join("\n");
  assert.equal(formatGpc(source, options), expected);
});

test("formatting keeps a space between repeated signs", () => {
  assert.equal(formatGpc("define A = - -1;\n", options), "define A = - -1;\n");
});

test("formatting measures string literals in UTF-16 code units", () => {
  const literals = ['"😀"', '"\u007f"', '"e\u0301"'];
  const width = 24;
  assert.equal(
    formatGpc(`main{b=g(${literals.join(",")});}`, { ...options, width }),
    [
      "main {",
      "  b = g(",
      ...literals.map(
        (literal, index) => `    ${literal}${index < literals.length - 1 ? "," : ""}`,
      ),
      "  );",
      "}",
      "",
    ].join("\n"),
  );
});

test("formatting refuses a script with comments", () => {
  assert.throws(() => formatGpc("int a; // note\n", options), /comments/);
});
