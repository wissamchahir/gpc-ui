import { toButton } from "../buttons.ts";

export type GamepadState = Pick<Gamepad, "buttons" | "axes">;
export type Inputs = ReadonlyMap<string, number>;

const STANDARD_BUTTONS = [
  "CROSS",
  "CIRCLE",
  "SQUARE",
  "TRIANGLE",
  "L1",
  "R1",
  "L2",
  "R2",
  "SHARE",
  "OPTIONS",
  "L3",
  "R3",
  "UP",
  "DOWN",
  "LEFT",
  "RIGHT",
  "PS",
  "TOUCH",
].map(toButton);
const STANDARD_STICKS = ["LX", "LY", "RX", "RY"].map(toButton);
const INPUT_MAXIMUM = 100;
const STICK_DEAD_ZONE = 0.12;
const REST = 0;

export const NO_INPUTS: Inputs = new Map();

const scale = (value: number): number => Math.round(value * INPUT_MAXIMUM);
const scaleStick = (value: number): number =>
  Math.abs(value) < STICK_DEAD_ZONE ? REST : scale(value);

export function readInputs(gamepad: GamepadState): Inputs {
  return new Map([
    ...STANDARD_BUTTONS.map((name, index): [string, number] => [
      name,
      scale(gamepad.buttons[index]?.value ?? REST),
    ]),
    ...STANDARD_STICKS.map((name, index): [string, number] => [
      name,
      scaleStick(gamepad.axes[index] ?? REST),
    ]),
  ]);
}

export function listChanges(previous: Inputs, next: Inputs): readonly [string, number][] {
  const names = new Set([...previous.keys(), ...next.keys()]);
  return [...names].flatMap((name): [string, number][] => {
    const value = next.get(name) ?? REST;
    return value === (previous.get(name) ?? REST) ? [] : [[name, value]];
  });
}

export function hasNewInput(previous: Inputs, next: Inputs): boolean {
  return listChanges(previous, next).some(
    ([name, value]) => value !== REST && (previous.get(name) ?? REST) === REST,
  );
}
