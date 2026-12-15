import { ANALYSIS_CODES } from "./analysis/codes.ts";
import { GENERATED_CONSTANTS } from "./constants.generated.ts";
import { FIRST_GLYPH_CODE, LAST_GLYPH_CODE } from "../simulator/display/font.ts";
import { OLED_BUFFER_LENGTH, OLED_HEIGHT, OLED_WIDTH } from "../simulator/display/oled.ts";
import {
  BUTTON_MAXIMUM,
  IDENTIFIER_MAXIMUM,
  TIME_MAXIMUM,
  isLimitedIdentifier,
} from "../simulator/device/zen-limits.ts";

export interface ArgumentSpecification {
  readonly minimum?: number;
  readonly maximum?: number;
  readonly isSoft?: boolean;
  readonly allowedValues?: readonly number[];
  readonly isCombo?: boolean;
  readonly isLvalue?: boolean;
}

interface BuiltinSignature {
  readonly name: string;
  readonly argumentList: readonly ArgumentSpecification[];
  readonly hasReturnValue: boolean;
  readonly alias?: { readonly to: string; readonly code: string };
  readonly isComboOnly?: boolean;
  readonly constantArguments?: readonly number[];
}

type SpecificationViolation = "set" | "minimum" | "maximum";

const { SPVAR_1, SPVAR_64, POLAR_RS, POLAR_LS, POLAR_GHOST, PS5_R2, PS5_L2 } = GENERATED_CONSTANTS;

const IDENTIFIER: ArgumentSpecification = { minimum: 0, maximum: IDENTIFIER_MAXIMUM };
const BUTTON: ArgumentSpecification = { minimum: 0, maximum: BUTTON_MAXIMUM };
const COLOR: ArgumentSpecification = { allowedValues: [0, 1] };
const ANGLE_FLAG: ArgumentSpecification = { allowedValues: [0, 1] };
const FLAG: ArgumentSpecification = {};
const ANY: ArgumentSpecification = {};
const createRange = (minimum: number, maximum: number, isSoft = false): ArgumentSpecification => ({
  minimum,
  maximum,
  isSoft,
});
const COMBO: ArgumentSpecification = { isCombo: true };
const VARIABLE: ArgumentSpecification = { isLvalue: true };
const SPVAR: ArgumentSpecification = createRange(SPVAR_1, SPVAR_64);
const STICK: ArgumentSpecification = { allowedValues: [POLAR_RS, POLAR_LS, POLAR_GHOST] };
const TRIGGER: ArgumentSpecification = { allowedValues: [PS5_R2, PS5_L2] };
const BIT = createRange(0, 31);
const OLED_X = createRange(0, OLED_WIDTH - 1);
const OLED_Y = createRange(0, OLED_HEIGHT - 1);
const BYTE = createRange(0, 255);
const PERCENT = createRange(0, 100);
const FONT_SIZE: ArgumentSpecification = { allowedValues: [0, 1, 2] };

const table = new Map<string, BuiltinSignature>();
function define(
  name: string,
  argumentList: readonly ArgumentSpecification[],
  hasReturnValue: boolean,
  extra: Partial<BuiltinSignature> = {},
): void {
  table.set(name, { name, argumentList, hasReturnValue, ...extra });
}

define("turn_off", [], false);
define("get_battery", [], true);
define("get_controller", [], true);
define("get_val", [IDENTIFIER], true);
define("get_ival", [IDENTIFIER], true);
define("get_keyboard", [createRange(4, 251)], true);
define("get_modifiers", [createRange(1, 255)], true);
define("get_lval", [BUTTON], true);
define("get_ptime", [BUTTON], true);
define("get_brtime", [BUTTON], true);
define("event_press", [BUTTON], true);
define("event_release", [BUTTON], true);
define("swap", [BUTTON, BUTTON], false);
define("block", [BUTTON, createRange(1, TIME_MAXIMUM)], false);
define("sensitivity", [BUTTON, createRange(0, 100, true), createRange(0, 327, true)], false);
define("deadzone", [
  BUTTON,
  BUTTON,
  createRange(-100, 101, true),
  createRange(-100, 100, true),
], false);
define("stickize", [IDENTIFIER, IDENTIFIER, createRange(0, 141, true)], false, {
  constantArguments: [0, 1],
});
define("ps4_touchpad", [createRange(0, 5)], true);
define("ps4_set_touchpad", [createRange(-100, 100), createRange(-100, 100)], false);

define("get_console", [], true);
define("set_val", [IDENTIFIER, ANY], false);
define("block_all_inputs", [], false);
define("set_polar", [STICK, createRange(0, 359), createRange(0, 32767)], false);
define("set_polar2", [STICK, createRange(0, 359), createRange(0, 15000)], false);
define("get_polar", [STICK, ANGLE_FLAG], true);
define("get_ipolar", [STICK, ANGLE_FLAG], true);
define("ps4_authtimeout", [], true);
define("output_reconnection", [], false);

define("get_ps4_lbar", [createRange(0, 7)], true);
define("set_ps4_lbar", [BYTE, BYTE, BYTE], false);
define("get_led", [createRange(0, 3)], true);
define("set_led", [createRange(0, 3), createRange(0, 3)], false);
define("set_ledx", [createRange(0, 3), createRange(0, 10)], false);
define("get_ledx", [], true);
define("reset_leds", [], false);
define("get_rumble", [createRange(0, 5)], true);
define("set_rumble", [createRange(0, 3), PERCENT], false);
define("block_rumble", [], false);
define("reset_rumble", [], false);
define("get_adt", [TRIGGER, createRange(0, 10)], true);
define("set_adt", [TRIGGER, createRange(0, 10), BYTE], false);
define("adt_off", [TRIGGER], false);
define("adt_cmp", [TRIGGER, ANY], true);
define("adt_setx", [TRIGGER, ANY], false);

define("get_pvar", [SPVAR, ANY, ANY, ANY], true);
define("set_pvar", [SPVAR, ANY], false);
define("get_bvar", [createRange(0, 1023)], true);
define("set_bvar", [createRange(0, 1023), ANY], false);
for (const name of ["dint8", "duint8", "dint16", "duint16", "dint32"]) define(name, [ANY], true);
define("dchar", [ANY], true, { alias: { to: "dint8", code: ANALYSIS_CODES.deprecatedDataAlias } });
define("dbyte", [ANY], true, { alias: { to: "duint8", code: ANALYSIS_CODES.deprecatedDataAlias } });
define("dword", [ANY], true, { alias: { to: "dint16", code: ANALYSIS_CODES.deprecatedDataAlias } });

define("cls_oled", [COLOR], false);
define("pixel_oled", [OLED_X, OLED_Y, COLOR], false);
define("line_oled", [OLED_X, OLED_Y, OLED_X, OLED_Y, createRange(1, OLED_WIDTH - 1), COLOR], false);
define("rect_oled", [
  OLED_X,
  OLED_Y,
  createRange(1, OLED_WIDTH),
  createRange(1, OLED_HEIGHT),
  FLAG,
  COLOR,
], false);
define("circle_oled", [OLED_X, OLED_Y, createRange(1, OLED_HEIGHT - 1), FLAG, COLOR], false);
define("putc_oled", [
  createRange(1, OLED_BUFFER_LENGTH),
  createRange(FIRST_GLYPH_CODE, LAST_GLYPH_CODE),
], false);
define("puts_oled", [OLED_X, OLED_Y, FONT_SIZE, createRange(1, OLED_BUFFER_LENGTH), COLOR], false);
define("image_oled", [OLED_X, OLED_Y, COLOR, FLAG, ANY], false);
define("print", [OLED_X, OLED_Y, FONT_SIZE, COLOR, ANY], false);
define("printf", [OLED_X, OLED_Y, FONT_SIZE, COLOR, ANY], false, {
  alias: { to: "print", code: ANALYSIS_CODES.deprecatedPrintAlias },
});

define("set_bit", [VARIABLE, BIT], false);
define("clear_bit", [VARIABLE, BIT], false);
define("test_bit", [ANY, BIT], true);
define("set_bits", [VARIABLE, ANY, BIT, ANY], false);
define("get_bits", [ANY, BIT, ANY], true);
for (const name of ["abs", "inv", "isqrt"]) define(name, [ANY], true);
for (const name of ["pow", "min", "max", "random", "atan2"]) define(name, [ANY, ANY], true);
define("clamp", [ANY, ANY, ANY], true);
for (const name of ["sin", "cos", "tan"]) define(name, [createRange(0, 360)], true);
for (const name of ["asin", "acos"]) define(name, [createRange(-10000, 10000)], true);

define("get_rtime", [], true);
define("get_slot", [], true);
define("load_slot", [createRange(0, 8)], false);
define("get_ctrlbutton", [], true);
define("vm_tctrl", [createRange(-9, 30)], false);
define("set_rgb", [BYTE, BYTE, BYTE], false);
define("set_hsb", [createRange(0, 360), PERCENT, PERCENT], false);
define("get_info", [ANY], true);
define("set_remapper", [BUTTON, BUTTON], false);
define("save_eeprom", [], false);

for (const name of ["combo_run", "combo_stop", "combo_restart", "combo_suspend", "combo_resume"])
  define(name, [COMBO], false);
for (const name of [
  "combo_running",
  "combo_suspended",
  "combo_current_step",
  "combo_step_time_left",
])
  define(name, [COMBO], true);
for (const name of ["combo_stop_all", "combo_suspend_all", "combo_resume_all"])
  define(name, [], false);
define("wait", [ANY], false, { isComboOnly: true });
define("call", [COMBO], false, { isComboOnly: true });

const UNCHECKED_BUILTINS: ReadonlySet<string> = new Set(["wait", "sin", "cos", "tan"]);
const SET_VALUE_NAME = "set_val";
const SET_VALUE_VALUE_INDEX = 1;

export function isUncheckedBuiltin(name: string): boolean {
  return UNCHECKED_BUILTINS.has(name);
}

export function isSetValueValue(name: string, index: number): boolean {
  return name === SET_VALUE_NAME && index === SET_VALUE_VALUE_INDEX;
}

export function findBuiltinSignature(name: string): BuiltinSignature | undefined {
  return table.get(name);
}

export function isBuiltinFunction(name: string): boolean {
  return table.has(name);
}

export function findSpecificationViolation(
  specification: ArgumentSpecification,
  value: number,
): SpecificationViolation | null {
  if (specification.allowedValues && !specification.allowedValues.includes(value)) return "set";
  if (specification.minimum !== undefined && value < specification.minimum) return "minimum";
  if (specification.maximum !== undefined && value > specification.maximum) return "maximum";
  return null;
}

export function formatViolationMessage(
  index: number,
  name: string,
  specification: ArgumentSpecification,
  value: number,
  violation: SpecificationViolation,
): string {
  switch (violation) {
    case "minimum":
      return `Argument ${index + 1} of '${name}' is ${value}, minimum is ${specification.minimum}`;
    case "maximum":
      return `Argument ${index + 1} of '${name}' is ${value}, maximum is ${specification.maximum}`;
    case "set":
      return `Argument ${index + 1} of '${name}' has value ${value} which is not in the allowed set`;
    default:
      return violation satisfies never;
  }
}

export function findSetValueSpecification(identifier: number): ArgumentSpecification | null {
  return isLimitedIdentifier(identifier) ? createRange(-100, 100, true) : null;
}
