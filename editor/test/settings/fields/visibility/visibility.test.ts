import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
  readVisibility,
  WAITING_FOR_SETTING,
  writeVisibility,
  type Visibility,
} from "../../../../src/settings/fields/visibility/visibility.ts";

const CLEARED = { when: undefined, whenHelp: undefined, only: undefined, onlyHelp: undefined };

describe("readVisibility", () => {
  test("reads a row without rules as always", () => {
    assert.deepEqual(readVisibility({}), { kind: "always" });
  });

  test("reads a setting that must be on", () => {
    assert.deepEqual(readVisibility({ when: "rapid_fire", whenHelp: "Turn it on" }), {
      kind: "setting",
      setting: "rapid_fire",
      isOn: true,
      hint: "Turn it on",
    });
  });

  test("reads a negated setting as off", () => {
    assert.deepEqual(readVisibility({ when: "!rapid_fire" }), {
      kind: "setting",
      setting: "rapid_fire",
      isOn: false,
      hint: "",
    });
  });

  test("reads a controller", () => {
    assert.deepEqual(readVisibility({ only: "ps5", onlyHelp: "PS5 only" }), {
      kind: "controller",
      controller: "ps5",
      hint: "PS5 only",
    });
  });

  test("ignores an unknown controller", () => {
    assert.deepEqual(readVisibility({ only: "switch" }), { kind: "always" });
  });

  test("prefers a setting over a controller", () => {
    assert.equal(readVisibility({ when: "a", only: "xbox" }).kind, "setting");
  });
});

describe("writeVisibility", () => {
  test("clears every key for always", () => {
    assert.deepEqual(writeVisibility({ kind: "always" }), CLEARED);
  });

  test("prefixes an off setting with an exclamation mark", () => {
    const written = writeVisibility({ kind: "setting", setting: "a", isOn: false, hint: "" });
    assert.equal(written["when"], "!a");
    assert.equal(written["whenHelp"], undefined);
  });

  test("writes nothing for the waiting state", () => {
    assert.deepEqual(writeVisibility(WAITING_FOR_SETTING), CLEARED);
  });

  test("writes a controller with its hint", () => {
    assert.deepEqual(writeVisibility({ kind: "controller", controller: "xbox", hint: "Xbox" }), {
      ...CLEARED,
      only: "xbox",
      onlyHelp: "Xbox",
    });
  });
});

describe("round trip", () => {
  const visibilities: readonly Visibility[] = [
    { kind: "always" },
    { kind: "setting", setting: "a", isOn: true, hint: "First" },
    { kind: "setting", setting: "a", isOn: false, hint: "" },
    { kind: "controller", controller: "playstation", hint: "" },
    { kind: "controller", controller: "xbox", hint: "Xbox" },
  ];

  for (const visibility of visibilities)
    test(`keeps ${JSON.stringify(visibility)}`, () => {
      assert.deepEqual(readVisibility(writeVisibility(visibility)), visibility);
    });
});
