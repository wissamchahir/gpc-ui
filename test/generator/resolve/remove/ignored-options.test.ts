import assert from "node:assert/strict";
import { test } from "node:test";
import { generatePreview } from "../../../../src/generator/generate/preview.ts";
import type { MenuFile, DrawingItem } from "../../../../src/generator/generate/menu-file.ts";

const FIRE = { switch: "Fire", id: "fire" };
const ZONE = { number: "Zone", id: "zone", minimum: 0, maximum: 10 };
const PROFILES = { count: 2, names: ["One", "Two"] };
const HELP = { text: "Help", body: "Hello" };
const STATS = { table: "Stats", columns: ["A", "B"], rows: [["X", 1]] };
const PANEL = { dashboard: "Panel", tiles: [{ label: "Zone", setting: "zone" }] };

const buildFile = (extra: object, items: DrawingItem[] = [FIRE, ZONE]): MenuFile => ({
  name: "Test",
  menu: { title: "MAIN", items },
  ...extra,
});

const CASES: readonly [string, MenuFile, MenuFile][] = [
  [
    "file keys",
    buildFile({
      editing: "select",
      labels: "clip",
      openAt: "home",
      bar: "top",
      messages: [{ id: "hello", text: "Hi" }],
      badges: true,
      marker: "dot",
      numbered: true,
      screenDrawing: {},
    }),
    buildFile({}),
  ],
  [
    "old values",
    buildFile({ controller: "auto", look: "arrow", toast: { look: "full", anchor: "center" } }),
    buildFile({}),
  ],
  [
    "toast parts",
    buildFile({ toast: { look: "top", frame: true, anchor: "topLeft" } }),
    buildFile({ toast: "top" }),
  ],
  [
    "words",
    buildFile({
      words: {
        on: "YES",
        off: "NO",
        hints: { open: "Go" },
        messages: { reset: "Gone" },
      },
    }),
    buildFile({}),
  ],
  [
    "rows",
    buildFile({}, [
      { ...FIRE, only: "xbox", onlyHelp: "Xbox", custom: "Radar", icon: "car" },
      ZONE,
    ]),
    buildFile({}),
  ],
  [
    "dimmed rows",
    buildFile({ hidden: "dimmed" }, [{ ...FIRE, only: "xbox" }, ZONE]),
    buildFile({ hidden: "dimmed" }),
  ],
  [
    "screen keys",
    buildFile({}, [
      { menu: "More", items: [FIRE], numbered: true },
      { ...HELP, roll: true, columns: 2, gap: 3 },
      { ...STATS, gap: 3, lines: "all" },
      { ...PANEL, font: "auto" },
      ZONE,
    ]),
    buildFile({}, [{ menu: "More", items: [FIRE] }, HELP, STATS, PANEL, ZONE]),
  ],
  [
    "sections",
    buildFile(
      {
        profiles: { ...PROFILES, rename: true, popup: true },
        save: { unused: true },
        welcome: { lines: ["Hi"], once: true, font: "large" },
        splash: { text: "Hi", font: "large" },
        status: { divider: "none", sleepAfter: 5 },
      },
      [{ profile: "Profile" }, FIRE],
    ),
    buildFile(
      {
        profiles: PROFILES,
        save: {},
        welcome: { lines: ["Hi"] },
        splash: { text: "Hi" },
        status: {},
      },
      [{ profile: "Profile" }, FIRE],
    ),
  ],
  [
    "a misplaced drawing",
    buildFile({ menu: { title: "MAIN", items: [FIRE], drawing: {}, screenDrawing: {} } }),
    buildFile({}, [FIRE]),
  ],
];

for (const [name, given, without] of CASES) {
  test(`${name} from the old engine do nothing`, () => {
    const unchanged = structuredClone(given);
    assert.equal(generatePreview(given), generatePreview(without));
    assert.deepEqual(given, unchanged);
  });
}
