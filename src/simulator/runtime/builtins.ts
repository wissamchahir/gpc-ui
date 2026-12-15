import {
  BITS_PER_BYTE,
  LARGEST_SHIFT,
  shiftLeft,
  shiftRightLogical,
  extendWordSign,
  clampInteger,
  foldBinaryOperation,
} from "../../gpc/integer/arithmetic.ts";
import { POOL_BASE } from "../program.ts";
import type { PoolRecord } from "../program.ts";
import { findSpvarSlot } from "../device/constants.ts";
import { GENERATED_CONSTANTS } from "../../gpc/constants.generated.ts";
import { BUTTON_MAXIMUM, TIME_MAXIMUM, isLimitedIdentifier } from "../device/zen-limits.ts";
import { OLED_BUFFER_LENGTH, OLED_HEIGHT, OLED_WIDTH } from "../display/oled.ts";
import type { Zen } from "./zen.ts";

type BuiltinImplementation = (
  zen: Zen,
  argumentValues: readonly number[],
  line: number,
  column: number,
) => number;

const FULL_TURN_DEGREES = 360;
const HALF_TURN_DEGREES = 180;
const PERCENT = 100;
const STICK_RANGE = 32767;
const STICK_RANGE_SHORT = 15000;
const TRIGONOMETRY_SCALE = 10000;
const TANGENT_LIMIT = 1000000;
const POWER_ITERATION_LIMIT = 64;
const LED_BLINK_MILLISECONDS = 400;
const LIGHTBAR_RED_INDEX = 5;
const LIGHTBAR_GREEN_INDEX = 6;
const LIGHTBAR_BLUE_INDEX = 4;
const CONSOLE_IDENTIFIER = 7;
const BYTE_SIGN_SHIFT = 24;
const SHORT_BYTES = 2;
const BYTE_BYTES = 1;
const INT_BYTES = 4;
const OUTSIDE_BITS_RANGE = `0..${LARGEST_SHIFT}`;
const LED_STEADY_STATE = 1;
const LED_BLINKING_STATE = 2;

export function computeBinaryOperation(
  zen: Zen,
  operator: string,
  left: number,
  right: number,
  line: number,
  column: number,
): number {
  warnAboutOperands(zen, operator, right, line, column);
  return foldBinaryOperation(operator, left, right) ?? 0;
}

function warnAboutOperands(
  zen: Zen,
  operator: string,
  right: number,
  line: number,
  column: number,
): void {
  const isShift = operator === "<<" || operator === ">>";
  if (operator === "/" && right === 0) zen.warn("Division by zero (result is 0)", line, column);
  if (operator === "%" && right === 0) zen.warn("Modulus by zero (result is 0)", line, column);
  if (isShift) warnIfOutsideBits(zen, right, "Shift amount", line, column);
}

function warnIfOutsideBits(
  zen: Zen,
  value: number,
  label: string,
  line: number,
  column: number,
): void {
  if (value < 0 || value > LARGEST_SHIFT)
    zen.warn(`${label} ${value} is outside ${OUTSIDE_BITS_RANGE}`, line, column);
}

export function setBitAt(zen: Zen, old: number, bit: number, line: number, column: number): number {
  warnIfOutsideBits(zen, bit, "Bit index", line, column);
  return old | shiftLeft(1, bit);
}

export function clearBitAt(
  zen: Zen,
  old: number,
  bit: number,
  line: number,
  column: number,
): number {
  warnIfOutsideBits(zen, bit, "Bit index", line, column);
  return old & ~shiftLeft(1, bit);
}

export function setBitsAt(old: number, value: number, index: number, mask: number): number {
  return (old & ~shiftLeft(mask, index)) | shiftLeft(value & mask, index);
}

const normalizeDegrees = (angle: number): number =>
  ((angle % FULL_TURN_DEGREES) + FULL_TURN_DEGREES) % FULL_TURN_DEGREES;
const convertToRadians = (angle: number): number =>
  (normalizeDegrees(angle) * Math.PI) / HALF_TURN_DEGREES;

const { PS4_RX, PS4_RY, PS4_LX, PS4_LY, POLAR_RS, POLAR_LS, DZ_CIRCLE } = GENERATED_CONSTANTS;

function findStickAxes(stick: number): [number, number] | null {
  if (stick === POLAR_RS) return [PS4_RX, PS4_RY];
  if (stick === POLAR_LS) return [PS4_LX, PS4_LY];
  return null;
}

function setPolar(zen: Zen, stick: number, angle: number, radius: number, scale: number): void {
  const axes = findStickAxes(stick);
  if (!axes) return;
  zen.inputValues[axes[0]] = Math.round(
    (Math.cos(convertToRadians(angle)) * radius * PERCENT) / scale,
  );
  zen.inputValues[axes[1]] = Math.round(
    (Math.sin(convertToRadians(angle)) * radius * PERCENT) / scale,
  );
}

function readPolar(source: Int32Array, stick: number, wantAngle: number): number {
  const axes = findStickAxes(stick);
  if (!axes) return 0;
  const horizontal = source[axes[0]] ?? 0,
    vertical = source[axes[1]] ?? 0;
  if (wantAngle)
    return (
      Math.round(
        normalizeDegrees((Math.atan2(vertical, horizontal) * HALF_TURN_DEGREES) / Math.PI),
      ) % FULL_TURN_DEGREES
    );
  return Math.min(
    STICK_RANGE,
    Math.round((Math.hypot(horizontal, vertical) * STICK_RANGE) / PERCENT),
  );
}

function readUnsignedData(
  zen: Zen,
  index: number,
  byteCount: number,
  line: number,
  column: number,
): number {
  const data = zen.program.dataBytes;
  if (index < 0 || index + byteCount > data.length) {
    zen.warn(
      `Data section read at ${index} is outside the ${data.length} byte data section`,
      line,
      column,
    );
    return 0;
  }
  let value = 0;
  for (let offset = 0; offset < byteCount; offset++)
    value |= (data[index + offset] ?? 0) << (BITS_PER_BYTE * offset);
  return value;
}

function signExtend(value: number, byteCount: number): number {
  switch (byteCount) {
    case BYTE_BYTES:
      return (value << BYTE_SIGN_SHIFT) >> BYTE_SIGN_SHIFT;
    case SHORT_BYTES:
      return extendWordSign(value);
    default:
      return value | 0;
  }
}

function readSignedData(
  zen: Zen,
  index: number,
  byteCount: number,
  line: number,
  column: number,
): number {
  return signExtend(readUnsignedData(zen, index, byteCount, line, column), byteCount);
}

function isPoolRecordOfKind<Kind extends PoolRecord["kind"]>(
  record: PoolRecord,
  kind: Kind,
): record is Extract<PoolRecord, { kind: Kind }> {
  return record.kind === kind;
}

function findPoolRecord<Kind extends PoolRecord["kind"]>(
  zen: Zen,
  address: number,
  kind: Kind,
  line: number,
  column: number,
): Extract<PoolRecord, { kind: Kind }> | null {
  const record = zen.program.pool[address - POOL_BASE];
  if (!record || !isPoolRecordOfKind(record, kind)) {
    zen.warn(`Address ${address} is not a const ${kind}`, line, column);
    return null;
  }
  return record;
}

export const BUILTIN_IMPLEMENTATIONS: Record<string, BuiltinImplementation> = {
  turn_off: () => 0,
  get_battery: (zen) => zen.battery,
  get_controller: (zen) => zen.controller,
  get_console: () => CONSOLE_IDENTIFIER,
  get_val: (zen, [identifier = 0]) => zen.inputValues[identifier] ?? 0,
  get_ival: (zen, [identifier = 0]) => zen.rawValues[identifier] ?? 0,
  get_lval: (zen, [identifier = 0]) => zen.lastOutputValues[identifier] ?? 0,
  get_ptime: (zen, [identifier = 0]) =>
    Math.min(TIME_MAXIMUM, zen.now - (zen.changedAt[identifier] ?? 0)),
  get_brtime: (zen, [identifier = 0]) =>
    Math.min(TIME_MAXIMUM, zen.now - (zen.releasedAt[identifier] ?? 0)),
  event_press: (zen, [identifier = 0]) => zen.pressEvents[identifier] ?? 0,
  event_release: (zen, [identifier = 0]) => zen.releaseEvents[identifier] ?? 0,
  get_keyboard: () => 0,
  get_modifiers: () => 0,
  swap: (zen, [first = 0, second = 0]) => {
    const held = zen.inputValues[first] ?? 0;
    zen.inputValues[first] = zen.inputValues[second] ?? 0;
    zen.inputValues[second] = held;
    return 0;
  },
  block: (zen, [identifier = 0, duration = 0]) => {
    zen.blockUntil[identifier] = Math.max(zen.blockUntil[identifier] ?? 0, zen.now + duration);
    return 0;
  },
  sensitivity: (zen, [identifier = 0, middle = 0, percent = 0]) => {
    zen.inputValues[identifier] = clampInteger(
      Math.trunc(middle + (((zen.inputValues[identifier] ?? 0) - middle) * percent) / PERCENT),
      -PERCENT,
      PERCENT,
    );
    return 0;
  },
  deadzone: (zen, [identifierX = 0, identifierY = 0, shape = 0, size = 0]) => {
    if (shape === DZ_CIRCLE) {
      const horizontal = zen.inputValues[identifierX],
        vertical = zen.inputValues[identifierY];
      if (horizontal === undefined || vertical === undefined) return 0;
      const radius = Math.hypot(horizontal, vertical);
      if (radius > 0 && radius < size) {
        zen.inputValues[identifierX] = Math.round((horizontal / radius) * size);
        zen.inputValues[identifierY] = Math.round((vertical / radius) * size);
      }
    } else {
      for (const [identifier, threshold] of [
        [identifierX, shape],
        [identifierY, size],
      ] as const) {
        const value = zen.inputValues[identifier];
        if (value === undefined) continue;
        if (value !== 0 && threshold > 0 && Math.abs(value) < threshold)
          zen.inputValues[identifier] = value < 0 ? -threshold : threshold;
      }
    }
    return 0;
  },
  stickize: () => 0,
  ps4_touchpad: () => 0,
  ps4_set_touchpad: () => 0,
  set_val: (zen, [identifier = 0, value = 0]) => {
    zen.setOutput(identifier, value);
    return 0;
  },
  block_all_inputs: (zen) => {
    for (let identifier = 0; identifier <= BUTTON_MAXIMUM; identifier++)
      if (isLimitedIdentifier(identifier)) zen.inputValues[identifier] = 0;
    return 0;
  },
  set_polar: (zen, [stick = 0, angle = 0, radius = 0]) => {
    setPolar(zen, stick, angle, radius, STICK_RANGE);
    return 0;
  },
  set_polar2: (zen, [stick = 0, angle = 0, radius = 0]) => {
    setPolar(zen, stick, angle, radius, STICK_RANGE_SHORT);
    return 0;
  },
  get_polar: (zen, [stick = 0, wantAngle = 0]) => readPolar(zen.inputValues, stick, wantAngle),
  get_ipolar: (zen, [stick = 0, wantAngle = 0]) => readPolar(zen.rawValues, stick, wantAngle),
  ps4_authtimeout: () => 0,
  output_reconnection: () => 0,
  get_ps4_lbar: (zen, [index = 0]) => zen.lightbar[index] ?? 0,
  set_ps4_lbar: (zen, [red = 0, green = 0, blue = 0]) => {
    zen.lightbar[LIGHTBAR_RED_INDEX] = red;
    zen.lightbar[LIGHTBAR_GREEN_INDEX] = green;
    zen.lightbar[LIGHTBAR_BLUE_INDEX] = blue;
    return 0;
  },
  get_led: (zen, [index = 0]) => zen.leds[index] ?? 0,
  set_led: (zen, [index = 0, value = 0]) => {
    zen.leds[index] = value;
    return 0;
  },
  set_ledx: (zen, [index = 0, blinks = 0]) => {
    zen.ledBlinks = blinks;
    zen.ledBlinksEndAt = zen.now + blinks * LED_BLINK_MILLISECONDS;
    zen.leds[index] = blinks === 0 ? LED_STEADY_STATE : LED_BLINKING_STATE;
    return 0;
  },
  get_ledx: (zen) => (zen.ledBlinks > 0 && zen.now < zen.ledBlinksEndAt ? 1 : 0),
  reset_leds: (zen) => {
    zen.leds.fill(0);
    zen.ledBlinks = 0;
    zen.ledBlinksEndAt = 0;
    return 0;
  },
  get_rumble: (zen, [index = 0]) => zen.rumble[index] ?? 0,
  set_rumble: (zen, [index = 0, value = 0]) => {
    zen.rumble[index] = value;
    zen.recordRumble(index, value);
    return 0;
  },
  block_rumble: () => 0,
  reset_rumble: (zen) => {
    zen.rumble.fill(0);
    return 0;
  },
  get_adt: (zen, [trigger = 0, index = 0]) => zen.getAdt(trigger)[index] ?? 0,
  set_adt: (zen, [trigger = 0, index = 0, value = 0]) => {
    zen.getAdt(trigger)[index] = value;
    return 0;
  },
  adt_off: (zen, [trigger = 0]) => {
    zen.getAdt(trigger).fill(0);
    return 0;
  },
  adt_cmp: (zen, [trigger = 0, address = 0], line, column) => {
    const record = findPoolRecord(zen, address, "adt", line, column);
    if (!record) return 0;
    const current = zen.getAdt(trigger);
    return record.bytes.every((byte, index) => current[index] === byte) ? 1 : 0;
  },
  adt_setx: (zen, [trigger = 0, address = 0], line, column) => {
    const record = findPoolRecord(zen, address, "adt", line, column);
    if (record) {
      record.bytes.forEach((byte, index) => {
        zen.getAdt(trigger)[index] = byte;
      });
    }
    return 0;
  },
  get_pvar: (zen, [variable = 0, minimum = 0, maximum = 0, fallback = 0], line, column) => {
    const slot = findSpvarSlot(variable);
    if (!slot) {
      zen.warn(`get_pvar slot ${variable} is not SPVAR_1..SPVAR_64`, line, column);
      return fallback;
    }
    const stored = zen.storage.spvar.get(slot);
    return stored === undefined || stored < minimum || stored > maximum ? fallback : stored;
  },
  set_pvar: (zen, [variable = 0, value = 0], line, column) => {
    const slot = findSpvarSlot(variable);
    if (!slot) {
      zen.warn(`set_pvar slot ${variable} is not SPVAR_1..SPVAR_64`, line, column);
      return 0;
    }
    zen.storage.spvar.set(slot, value | 0);
    zen.pvarWrites.push(slot);
    return 0;
  },
  get_bvar: (zen, [index = 0]) => zen.storage.bvar.get(index) ?? 0,
  set_bvar: (zen, [index = 0, value = 0]) => {
    zen.storage.bvar.set(index, extendWordSign(value));
    return 0;
  },
  dint8: (zen, [index = 0], line, column) => readSignedData(zen, index, BYTE_BYTES, line, column),
  duint8: (zen, [index = 0], line, column) =>
    readUnsignedData(zen, index, BYTE_BYTES, line, column),
  dint16: (zen, [index = 0], line, column) => readSignedData(zen, index, SHORT_BYTES, line, column),
  duint16: (zen, [index = 0], line, column) =>
    readUnsignedData(zen, index, SHORT_BYTES, line, column),
  dint32: (zen, [index = 0], line, column) => readSignedData(zen, index, INT_BYTES, line, column),

  cls_oled: (zen, [color = 0]) => {
    zen.display.clear(color);
    return 0;
  },
  pixel_oled: (zen, [x = 0, y = 0, color = 0]) => {
    zen.display.drawPixel(x, y, color);
    return 0;
  },
  line_oled: (zen, [startX = 0, startY = 0, endX = 0, endY = 0, thickness = 0, color = 0]) => {
    zen.display.drawLine(startX, startY, endX, endY, thickness, color);
    return 0;
  },
  rect_oled: (zen, [x = 0, y = 0, width = 0, height = 0, fill = 0, color = 0], line, column) => {
    if (x + width > OLED_WIDTH || y + height > OLED_HEIGHT)
      zen.warn(
        `rect_oled ${x},${y} ${width}x${height} extends past the ${OLED_WIDTH}x${OLED_HEIGHT} screen`,
        line,
        column,
      );
    zen.display.drawRectangle(x, y, width, height, fill !== 0, color);
    return 0;
  },
  circle_oled: (zen, [x = 0, y = 0, radius = 0, fill = 0, color = 0], line, column) => {
    if (
      x - radius < 0 ||
      y - radius < 0 ||
      x + radius > OLED_WIDTH - 1 ||
      y + radius > OLED_HEIGHT - 1
    )
      zen.warn(`circle_oled at ${x},${y} radius ${radius} extends past the screen`, line, column);
    zen.display.drawCircle(x, y, radius, fill !== 0, color);
    return 0;
  },
  putc_oled: (zen, [position = 0, code = 0]) => {
    if (position >= 1 && position <= OLED_BUFFER_LENGTH) zen.display.buffer[position - 1] = code;
    return 0;
  },
  puts_oled: (zen, [x = 0, y = 0, font = 0, length = 0, color = 0]) => {
    zen.display.drawText(
      x,
      y,
      font,
      zen.display.buffer.slice(0, clampInteger(length, 0, OLED_BUFFER_LENGTH)),
      color,
    );
    return 0;
  },
  image_oled: (zen, [x = 0, y = 0, color = 0, clearBackground = 0, address = 0], line, column) => {
    const record = findPoolRecord(zen, address, "image", line, column);
    if (record)
      zen.display.drawImage(
        x,
        y,
        color,
        clearBackground !== 0,
        record.width,
        record.height,
        record.bytes,
      );
    return 0;
  },
  print: (zen, [x = 0, y = 0, font = 0, color = 0, address = 0], line, column) => {
    const record = findPoolRecord(zen, address, "string", line, column);
    if (record)
      zen.display.drawText(
        x,
        y,
        font,
        [...record.text].map((character) => character.charCodeAt(0)),
        color,
      );
    return 0;
  },

  test_bit: (zen, [value = 0, bit = 0], line, column) => {
    warnIfOutsideBits(zen, bit, "Bit index", line, column);
    return (value & shiftLeft(1, bit)) === 0 ? 0 : 1;
  },
  get_bits: (_zen, [value = 0, index = 0, mask = 0]) => shiftRightLogical(value, index) & mask,
  abs: (_zen, [value = 0]) => Math.abs(value) | 0,
  inv: (_zen, [value = 0]) => -value | 0,
  pow: (zen, [base = 0, exponent = 0], line, column) => {
    if (exponent < 0) {
      zen.warn("pow with a negative exponent gives 0", line, column);
      return 0;
    }
    let result = 1;
    for (let step = 0; step < Math.min(exponent, POWER_ITERATION_LIMIT); step++)
      result = Math.imul(result, base);
    return result;
  },
  isqrt: (zen, [value = 0], line, column) => {
    if (value < 0) {
      zen.warn("isqrt of a negative value gives 0", line, column);
      return 0;
    }
    return Math.floor(Math.sqrt(value));
  },
  random: (zen, [first = 0, second = 0]) => {
    const minimum = Math.min(first, second),
      maximum = Math.max(first, second);
    return minimum + Math.floor(zen.generateRandom() * (maximum - minimum + 1));
  },
  clamp: (_zen, [value = 0, minimum = 0, maximum = 0]) => clampInteger(value, minimum, maximum),
  min: (_zen, [first = 0, second = 0]) => Math.min(first, second),
  max: (_zen, [first = 0, second = 0]) => Math.max(first, second),
  sin: (_zen, [angle = 0]) => Math.round(Math.sin(convertToRadians(angle)) * TRIGONOMETRY_SCALE),
  cos: (_zen, [angle = 0]) => Math.round(Math.cos(convertToRadians(angle)) * TRIGONOMETRY_SCALE),
  tan: (_zen, [angle = 0]) =>
    clampInteger(
      Math.round(Math.tan(convertToRadians(angle)) * TRIGONOMETRY_SCALE),
      -TANGENT_LIMIT,
      TANGENT_LIMIT,
    ),
  asin: (_zen, [value = 0]) =>
    Math.round((Math.asin(value / TRIGONOMETRY_SCALE) * HALF_TURN_DEGREES) / Math.PI),
  acos: (_zen, [value = 0]) =>
    Math.round((Math.acos(value / TRIGONOMETRY_SCALE) * HALF_TURN_DEGREES) / Math.PI),
  atan2: (_zen, [y = 0, x = 0]) => Math.round((Math.atan2(y, x) * HALF_TURN_DEGREES) / Math.PI),

  get_rtime: (zen) => zen.lastCycleMilliseconds,
  get_slot: (zen) => zen.slot,
  load_slot: (zen, [slot = 0]) => {
    zen.requestedSlot = slot;
    return 0;
  },
  get_ctrlbutton: () => 0,
  vm_tctrl: (zen, [offset = 0]) => {
    zen.nextOffset = offset;
    return 0;
  },
  set_rgb: () => 0,
  set_hsb: () => 0,
  get_info: () => 0,
  set_remapper: () => 0,
  save_eeprom: () => 0,

  combo_run: (zen, [combo = 0]) => {
    zen.runCombo(combo);
    return 0;
  },
  combo_stop: (zen, [combo = 0]) => {
    zen.stopCombo(combo);
    return 0;
  },
  combo_restart: (zen, [combo = 0]) => {
    zen.restartCombo(combo);
    return 0;
  },
  combo_suspend: (zen, [combo = 0]) => {
    zen.suspendCombo(combo);
    return 0;
  },
  combo_resume: (zen, [combo = 0]) => {
    zen.resumeCombo(combo);
    return 0;
  },
  combo_running: (zen, [combo = 0]) => (zen.readComboState(combo).isRunning ? 1 : 0),
  combo_suspended: (zen, [combo = 0]) => (zen.readComboState(combo).isSuspended ? 1 : 0),
  combo_current_step: (zen, [combo = 0]) => zen.readComboCurrentStep(combo),
  combo_step_time_left: (zen, [combo = 0]) => zen.readComboTimeLeft(combo),
  combo_stop_all: (zen) => {
    zen.forEachCombo((combo) => zen.stopCombo(combo));
    return 0;
  },
  combo_suspend_all: (zen) => {
    zen.forEachCombo((combo) => zen.suspendCombo(combo));
    return 0;
  },
  combo_resume_all: (zen) => {
    zen.forEachCombo((combo) => zen.resumeCombo(combo));
    return 0;
  },
  wait: () => 0,
  call: () => 0,
};
