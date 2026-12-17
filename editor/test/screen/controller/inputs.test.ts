import assert from "node:assert/strict";
import { test } from "node:test";
import {
  hasNewInput,
  listChanges,
  NO_INPUTS,
  readInputs,
  type GamepadState,
} from "../../../src/screen/controller/inputs.ts";

const BUTTON_COUNT = 18;
const TRIANGLE = 3;
const LEFT_TRIGGER = 6;

function createGamepad(
  values: Readonly<Record<number, number>>,
  axes: readonly number[],
): GamepadState {
  return {
    buttons: Array.from({ length: BUTTON_COUNT }, (_, index) => {
      const value = values[index] ?? 0;
      return { pressed: value > 0, touched: value > 0, value };
    }),
    axes,
  };
}

test("readInputs maps the standard layout to Zen buttons", () => {
  const inputs = readInputs(createGamepad({ [TRIANGLE]: 1 }, [0, 0, 0, 0]));
  assert.equal(inputs.get("PS5_TRIANGLE"), 100);
  assert.equal(inputs.get("PS5_CROSS"), 0);
});

test("readInputs keeps how far a trigger is pulled", () => {
  const inputs = readInputs(createGamepad({ [LEFT_TRIGGER]: 0.5 }, [0, 0, 0, 0]));
  assert.equal(inputs.get("PS5_L2"), 50);
});

test("readInputs ignores stick drift", () => {
  const inputs = readInputs(createGamepad({}, [0.05, -0.08, 0, 0]));
  assert.equal(inputs.get("PS5_LX"), 0);
  assert.equal(inputs.get("PS5_LY"), 0);
});

test("readInputs reads a stick past its dead zone", () => {
  assert.equal(readInputs(createGamepad({}, [0, 0, -0.5, 0])).get("PS5_RX"), -50);
});

test("listChanges releases every input when the controller leaves", () => {
  const held = readInputs(createGamepad({ [TRIANGLE]: 1 }, [0, 0, 0, 0]));
  assert.deepEqual(listChanges(held, NO_INPUTS), [["PS5_TRIANGLE", 0]]);
});

test("hasNewInput is true when a button goes down", () => {
  const rest = readInputs(createGamepad({}, [0, 0, 0, 0]));
  const pressed = readInputs(createGamepad({ [TRIANGLE]: 1 }, [0, 0, 0, 0]));
  assert.equal(hasNewInput(rest, pressed), true);
});

test("hasNewInput is false when a button comes up", () => {
  const rest = readInputs(createGamepad({}, [0, 0, 0, 0]));
  const pressed = readInputs(createGamepad({ [TRIANGLE]: 1 }, [0, 0, 0, 0]));
  assert.equal(hasNewInput(pressed, rest), false);
});
