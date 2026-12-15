import assert from "node:assert/strict";
import { test } from "node:test";
import {
  clampInteger,
  foldBinaryOperation,
  foldUnaryOperation,
  shiftLeft,
  shiftRightLogical,
} from "../../../src/gpc/integer/arithmetic.ts";

const SMALLEST_INTEGER = -2147483648;

test("a shift count of 32 to 255 shifts every bit out, as on the Zen", () => {
  assert.equal(shiftLeft(1, 32), 0);
  assert.equal(shiftLeft(1, 33), 0);
  assert.equal(shiftLeft(-1, 32), 0);
  assert.equal(shiftLeft(1, -1), 0);
  assert.equal(foldBinaryOperation(">>", 256, 40), 0);
  assert.equal(foldBinaryOperation(">>", -8, 32), -1);
  assert.equal(foldBinaryOperation(">>", -8, -1), -1);
  assert.equal(foldBinaryOperation(">>", 8, -1), 0);
  assert.equal(shiftRightLogical(-1, 32), 0);
});

test("a shift count uses only its lowest byte, as on the Zen", () => {
  assert.equal(shiftLeft(1, 256), 1);
  assert.equal(shiftLeft(1, 257), 2);
  assert.equal(shiftLeft(1, -255), 2);
  assert.equal(shiftLeft(1, -256), 1);
  assert.equal(foldBinaryOperation(">>", -8, 257), -4);
  assert.equal(foldBinaryOperation(">>", 64, 258), 16);
});

test("a shift count of 0 to 31 shifts normally", () => {
  assert.equal(shiftLeft(1, 31), SMALLEST_INTEGER);
  assert.equal(foldBinaryOperation(">>", -8, 1), -4);
  assert.equal(foldBinaryOperation(">>", -1, 31), -1);
  assert.equal(shiftRightLogical(-16, 28), 15);
  assert.equal(foldBinaryOperation("<<", 1, 40), 0);
  assert.equal(foldBinaryOperation(">>", -8, 40), -1);
});

test("clamp checks the minimum first when the bounds are inverted, as on the Zen", () => {
  assert.equal(clampInteger(5, 10, 0), 10);
  assert.equal(clampInteger(15, 10, 0), 0);
  assert.equal(clampInteger(-5, 10, 0), 10);
});

test("negating and subtracting from the smallest integer wrap, as on the Zen", () => {
  assert.equal(foldUnaryOperation("-", SMALLEST_INTEGER), SMALLEST_INTEGER);
  assert.equal(foldUnaryOperation("-", 2147483648), SMALLEST_INTEGER);
  assert.ok(requirePositive(foldBinaryOperation("-", SMALLEST_INTEGER, 1)));
});

function requirePositive(value: number | undefined): boolean {
  return value !== undefined && value > 0;
}
