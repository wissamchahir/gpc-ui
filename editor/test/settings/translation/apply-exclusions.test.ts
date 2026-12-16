import assert from "node:assert/strict";
import { test } from "node:test";
import { edit } from "./edit.ts";

const ACTION = { action: "Reset", do: "reset" };

test("setting a question clears hold", () => {
  assert.deepEqual(edit("action", { ...ACTION, hold: true }, { confirm: "Sure?" }), {
    ...ACTION,
    confirm: "Sure?",
  });
});

test("setting hold clears the question", () => {
  assert.deepEqual(edit("action", { ...ACTION, confirm: "Sure?" }, { hold: true }), {
    ...ACTION,
    hold: true,
  });
});

test("turning hold off keeps the question", () => {
  assert.deepEqual(edit("action", { ...ACTION, confirm: "Sure?" }, { hold: false }), {
    ...ACTION,
    confirm: "Sure?",
  });
});

test("a full picture clears its title", () => {
  assert.deepEqual(edit("picture", { picture: "P", pixels: ["#"], title: "T" }, { full: true }), {
    picture: "P",
    pixels: ["#"],
    full: true,
  });
});

test("a bar clears the digits editor and the unit", () => {
  assert.deepEqual(
    edit(
      "number",
      { number: "N", minimum: 0, maximum: 9, edit: "digits", unit: "%" },
      { bar: true },
    ),
    { number: "N", minimum: 0, maximum: 9, bar: true },
  );
});

test("digits clear the bar", () => {
  assert.deepEqual(edit("number", { number: "N", bar: true }, { edit: "digits" }), {
    number: "N",
    edit: "digits",
  });
});

test("a unit is dropped while the number shows a bar", () => {
  assert.deepEqual(edit("number", { number: "N", bar: true }, { unit: "%" }), {
    number: "N",
    bar: true,
  });
});

test("a variable on a gauge clears the settings of a turned dial", () => {
  assert.deepEqual(
    edit("gauge", { gauge: "G", minimum: 0, maximum: 9, step: 2, wrap: true }, { value: "speed" }),
    { gauge: "G", minimum: 0, maximum: 9, value: "speed" },
  );
});

test("a step on a gauge clears the variable", () => {
  assert.deepEqual(edit("gauge", { gauge: "G", value: "speed" }, { step: 2 }), {
    gauge: "G",
    step: 2,
  });
});

test("a dashboard clears the other status options", () => {
  assert.deepEqual(
    edit("status", { show: ["a"], layout: "big", divider: "line" }, { dashboard: "stats" }),
    { dashboard: "stats" },
  );
});

test("a setting on the status screen clears the dashboard", () => {
  assert.deepEqual(edit("status", { dashboard: "stats" }, { layout: "big" }), { layout: "big" });
});

test("a hint is dropped while the status screen shows a setting", () => {
  assert.deepEqual(edit("status", { show: ["a"] }, { hint: "Hold L2" }), { show: ["a"] });
});

test("a setting on the status screen clears the hint", () => {
  assert.deepEqual(edit("status", { hint: "Hold L2" }, { show: ["a"] }), { show: ["a"] });
});

test("wakeOn is dropped while the screen never sleeps", () => {
  assert.deepEqual(edit("status", { sleepAfter: 0 }, { wakeOn: "button" }), { sleepAfter: 0 });
});

test("a sleep of zero clears wakeOn", () => {
  assert.deepEqual(edit("status", { wakeOn: "button" }, { sleepAfter: 0 }), { sleepAfter: 0 });
});

test("a radio look clears pick", () => {
  assert.deepEqual(edit("choice", { choice: "C", pick: "cycle" }, { look: "radio" }), {
    choice: "C",
    look: "radio",
  });
});

test("picking a list clears the segments look", () => {
  assert.deepEqual(edit("choice", { choice: "C", look: "segments" }, { pick: "list" }), {
    choice: "C",
    pick: "list",
  });
});

test("a cycle pick keeps the segments look", () => {
  assert.deepEqual(edit("choice", { choice: "C", look: "segments" }, { pick: "cycle" }), {
    choice: "C",
    look: "segments",
    pick: "cycle",
  });
});

test("invert is dropped on a result text", () => {
  assert.deepEqual(edit("text", { text: "T", body: "B", look: "result" }, { invert: true }), {
    text: "T",
    body: "B",
    look: "result",
  });
});

test("a screen saver text goes when the screen saver shows something else", () => {
  assert.deepEqual(edit("screenSaver", { show: "text", text: "Hi" }, { show: "status" }), {
    show: "status",
  });
});

test("a font is dropped while the splash has a picture", () => {
  assert.deepEqual(edit("splash", { pixels: ["#"] }, { font: "large" }), { pixels: ["#"] });
});

test("closeAfterSaves is dropped while the menu never closes by itself", () => {
  assert.deepEqual(edit("script", {}, { closeAfterSaves: false }), {});
});

test("closeAfterSaves is stored when the menu closes by itself", () => {
  assert.deepEqual(edit("script", { closeAfter: 30 }, { closeAfterSaves: false }), {
    closeAfter: 30,
    closeAfterSaves: false,
  });
});

test("closeAfterSaves goes when closeAfter is cleared", () => {
  assert.deepEqual(
    edit("script", { closeAfter: 30, closeAfterSaves: false }, { closeAfter: 0 }),
    {},
  );
});
