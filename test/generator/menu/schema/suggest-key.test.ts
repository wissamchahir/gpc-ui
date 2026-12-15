import { test } from "node:test";
import assert from "node:assert/strict";
import { readMenu } from "../../../../src/generator/menu/read.ts";
import { MenuError } from "../../../../src/generator/menu/error.ts";
import { UNKNOWN_KEY } from "../../../../src/generator/menu/schema/suggest-key.ts";
import { readResolvedMenu } from "../../../../src/generator/resolve/read.ts";
import type { MenuFile } from "../../../../src/generator/generate/menu-file.ts";
import { collectProblems } from "../../../collect-problems.ts";
import { requireValue } from "../../../require-value.ts";

const buildFile = (
  extra: Readonly<Record<string, unknown>> = {},
  items: readonly unknown[] = [{ switch: "Rapid fire", id: "rapid_fire" }],
) => ({ name: "Keys", menu: { items }, ...extra });

const listUnknownProblems = (file: unknown): string[] =>
  collectProblems(file).filter((problem) => problem.includes(UNKNOWN_KEY));

test('keys: a misspelled "default" on a switch is a problem that names the right key', () => {
  const problems = listUnknownProblems(
    buildFile({}, [{ switch: "Rapid fire", id: "rapid_fire", defualt: true }]),
  );
  assert.deepEqual(problems, [
    'menu item 1: "defualt" is not a key GPC UI knows here, so it would do nothing; did you mean "default"?',
  ]);
});

test("keys: the same file without the typo builds, and the switch starts on", () => {
  const menu = readResolvedMenu(
    buildFile({ status: false }, [
      { switch: "Rapid fire", id: "rapid_fire", default: true },
    ]) as unknown as MenuFile,
  );
  assert.equal(requireValue(menu.items[0]).initial, 1);
});

test("keys: unknown keys are found at every level of the file", () => {
  const file = buildFile(
    {
      nmae: "x",
      status: { show: ["rapid_fire"], sleepafter: 30 },
      splash: { text: "HI", secnds: 2 },
      welcome: { lines: ["Hi"], foter: "x" },
      profiles: { count: 2, renmae: true },
    },
    [
      { switch: "Rapid fire", id: "rapid_fire" },
      {
        menu: "More",
        tittle: "MORE",
        items: [{ number: "Delay", id: "delay", minimum: 0, maximum: 10, stpe: 2 }],
      },
      {
        tabs: "Tabs",
        pages: [
          { title: "A", items: [{ switch: "A", id: "a" }] },
          { title: "B", itmes: [], items: [{ switch: "B", id: "b" }] },
        ],
      },
      { choice: "Mode", id: "mode", options: ["One", "Two"], defalt: "One" },
      { text: "Help", body: "Hello", algin: "center" },
      { profile: "Profile" },
    ],
  );
  const problems = listUnknownProblems(file);
  const expectedSuggestions = [
    ["menu file", "nmae", "name"],
    ["status", "sleepafter", "sleepAfter"],
    ["splash", "secnds", "seconds"],
    ["welcome", "foter", "footer"],
    ["profiles", "renmae", "rename"],
    ["menu item 2", "tittle", "title"],
    ["menu item 2, item 1", "stpe", "step"],
    ["menu item 3, page 2", "itmes", "items"],
    ["menu item 4", "defalt", "default"],
    ["menu item 5", "algin", "align"],
  ];
  for (const [where, typed, meant] of expectedSuggestions) {
    assert.ok(
      problems.some(
        (problem) =>
          problem.startsWith(`${where}: "${typed}" ${UNKNOWN_KEY}`) &&
          problem.endsWith(`did you mean "${meant}"?`),
      ),
      `${where} "${typed}" → "${meant}" in:\n${problems.join("\n")}`,
    );
  }
  assert.equal(problems.length, expectedSuggestions.length);
});

test("keys: next to other problems, only near misses are reported, since the reader may have stopped before a key", () => {
  const problems = collectProblems(
    buildFile({ profiles: { count: 17, rename: true } }, [{ switch: "A", id: "a", defualt: true }]),
  );
  assert.ok(problems.some((problem) => problem.includes('"defualt"')));
  assert.ok(!problems.some((problem) => problem.includes('"rename"')));
  assert.ok(problems.some((problem) => problem.startsWith("profiles")));
});

test("keys: a key far from any known one lists what the object can have", () => {
  const [problem] = listUnknownProblems(buildFile({ splash: { zzzz: 1 } }));
  assert.match(requireValue(problem), /^splash: "zzzz" .*here it can have .*"seconds"/);
});

test("keys: the hand-checked objects suggest too: controls", () => {
  const problems = collectProblems(
    buildFile({
      controls: { acept: "CROSS" },
    }),
  );
  for (const [typed, meant] of [["acept", "accept"]]) {
    assert.ok(
      problems.some(
        (problem) => problem.includes(`"${typed}"`) && problem.includes(`did you mean "${meant}"?`),
      ),
      `${typed} → ${meant} in:\n${problems.join("\n")}`,
    );
  }
});

test("keys: maps whose keys are names (controls) are not checked as keys", () => {
  const file = buildFile({ controls: { accept: "CIRCLE", back: "CROSS" } });
  assert.deepEqual(listUnknownProblems(file), []);
});

test('keys: "flip" was removed, and a menu file that still has it says so', () => {
  for (const flip of [true, false, "upside_down"]) {
    assert.deepEqual(collectProblems(buildFile({ flip })), [
      'flip: this option was removed, because GPC UI no longer turns the screen upside down; delete "flip" from the menu file',
    ]);
  }
  assert.deepEqual(
    collectProblems(
      buildFile({}, [{ switch: "Rapid fire", id: "rapid_fire" }, { flip: "Upside down" }]),
    ),
    [
      'menu item 2: the { "flip": ... } row was removed, because GPC UI no longer turns the screen upside down; delete this row',
    ],
  );
});

test("unused options produce one error naming the option", () => {
  for (const [extra, key] of [[{ timing: { repeatEvery: 20 } }, "timing"]] as const) {
    assert.throws(
      () => readResolvedMenu(buildFile(extra) as unknown as MenuFile),
      (error: unknown) => {
        assert.ok(error instanceof Error);
        assert.equal(error.message.split(`"${key}"`).length, 2, error.message);
        return true;
      },
    );
  }
});

test("a PNG file name or a threshold asks for rows of # and . drawn in the editor", () => {
  for (const file of [
    buildFile({}, [{ picture: "Logo", pixels: "logo.png" }]),
    buildFile({}, [{ picture: "Logo", pixels: ["#."], threshold: 100 }]),
    buildFile({}, [{ text: "Logo", body: "A logo", pixels: "logo.png" }]),
    buildFile({ splash: { pixels: "logo.png" } }),
    buildFile({ splash: { pixels: ["#."], threshold: 100 } }),
  ]) {
    assert.throws(
      () => readMenu(file),
      (error: unknown) => {
        assert.ok(error instanceof MenuError);
        assert.match(error.message, /draw the picture as rows of # and \. in the editor/);
        return true;
      },
    );
  }
});

test("the splash accepts 0.1 to 10 seconds inclusive", () => {
  for (const seconds of [0.1, 10])
    assert.deepEqual(collectProblems(buildFile({ splash: { seconds } })), []);
  for (const seconds of [0.09, 10.01])
    assert.match(collectProblems(buildFile({ splash: { seconds } })).join("\n"), /0\.1 to 10/);
});

test("explicit text columns start at two", () => {
  assert.deepEqual(collectProblems(buildFile({}, [{ text: "Read", body: "Hi", columns: 2 }])), []);
  assert.match(
    collectProblems(buildFile({}, [{ text: "Read", body: "Hi", columns: 1 }])).join("\n"),
    /"columns".*2 to/,
  );
});

test("dashboard spans stay within the dashboard's columns", () => {
  const withSpan = (span: number) =>
    buildFile({ code: "int score;" }, [
      { dashboard: "Stats", columns: 2, tiles: [{ label: "Score", value: "score", span }] },
    ]);
  assert.deepEqual(collectProblems(withSpan(2)), []);
  assert.match(collectProblems(withSpan(0)).join("\n"), /"span".*from 1/);
  assert.match(collectProblems(withSpan(3)).join("\n"), /"span".*1 to 2/);
});

test("steps require two to eight pages", () => {
  const withPages = (count: number) =>
    buildFile({}, [
      { steps: "Read", pages: Array.from({ length: count }, () => ({ title: "Hi", body: "Go" })) },
    ]);
  for (const count of [2, 8]) assert.deepEqual(collectProblems(withPages(count)), []);
  for (const count of [1, 9])
    assert.match(collectProblems(withPages(count)).join("\n"), /2 to 8 "pages"/);
});

test("Object prototype names cannot be used as timing options or fonts", () => {
  for (const name of ["constructor", "toString"]) {
    assert.match(
      collectProblems(buildFile({ splash: { [name]: 1 } })).join("\n"),
      new RegExp(`"${name}" is not a key`),
    );
    assert.match(
      collectProblems(buildFile({ splash: { font: name } })).join("\n"),
      /the font of the text/,
    );
  }
});
