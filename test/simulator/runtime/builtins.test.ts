import assert from "node:assert/strict";
import { test } from "node:test";
import { findConstantValue, createStorage } from "../../../src/simulator/index.ts";
import { boot } from "../boot.ts";
import { runCycles } from "../boot.ts";
import { readNumberVariable } from "../../read-number-variable.ts";
import { requireValue } from "../../require-value.ts";

const SIXTEEN_BIT_RANGE = 65536;

test("constant values are the ones Cronus's compiler uses", () => {
  assert.equal(findConstantValue("PS4_CROSS"), 19);
  assert.equal(findConstantValue("PS5_CROSS"), 19);
  assert.equal(findConstantValue("PS5_OPTIONS"), 2);
  assert.equal(findConstantValue("PS5_CREATE"), undefined);
  assert.equal(findConstantValue("SWI_A"), 18);
  assert.equal(findConstantValue("XB1_SHARE"), 27);
  assert.equal(findConstantValue("TRACE_1"), 38);
  assert.equal(findConstantValue("OLED_FONT_LARGE"), 2);
  assert.equal(findConstantValue("ASCII_PS_CROSS"), 127);
  assert.equal(findConstantValue("ASCII_DIGIT0"), 48);
  assert.equal(findConstantValue("BITMASK_32"), -2147483648);
  assert.equal(findConstantValue("NOT_A_CONSTANT"), undefined);
  assert.equal(
    requireValue(findConstantValue("SPVAR_2")) - requireValue(findConstantValue("SPVAR_1")),
    1,
  );
});

test("get_ival is raw, get_val is the working value, get_lval is last cycle output", () => {
  const zen = boot(`
    int raw; int cur; int last; int lastBefore;
    main {
      lastBefore = get_lval(PS5_R2);
      set_val(PS5_R2, 40);
      raw = get_ival(PS5_R2); cur = get_val(PS5_R2); last = get_lval(PS5_R2);
    }
  `);
  zen.setInput(requireValue(findConstantValue("PS5_R2")), 75);
  zen.step();
  assert.deepEqual(
    [
      zen.readVariable("raw"),
      zen.readVariable("cur"),
      zen.readVariable("last"),
      zen.readVariable("lastBefore"),
    ],
    [75, 40, 0, 0],
  );
  assert.equal(zen.readOutput("PS5_R2"), 40);
  zen.step();
  assert.equal(zen.readVariable("lastBefore"), 40);
});

test("event_press and event_release fire for one cycle", () => {
  const zen = boot(
    "int p; int r; main { p += event_press(PS5_CROSS); r += event_release(PS5_CROSS); }",
  );
  zen.step();
  zen.press("PS5_CROSS");
  zen.run(100);
  assert.equal(zen.readVariable("p"), 1);
  assert.equal(zen.readVariable("r"), 0);
  zen.release("PS5_CROSS");
  zen.run(100);
  assert.equal(zen.readVariable("r"), 1);
});

test("get_ptime and get_brtime count milliseconds", () => {
  const zen = boot(
    "int held; int since; main { held = get_ptime(PS5_CROSS); since = get_brtime(PS5_CROSS); }",
  );
  zen.step();
  zen.press("PS5_CROSS");
  zen.run(200);
  assert.equal(zen.readVariable("held"), 200 - 10);
  zen.release("PS5_CROSS");
  zen.run(100);
  assert.equal(zen.readVariable("since"), 90);
});

test("tap presses, holds and releases", () => {
  const zen = boot(
    "int n; int down; main { n += event_press(PS5_CROSS); down = get_ival(PS5_CROSS); }",
  );
  zen.tap("PS5_CROSS");
  assert.equal(zen.readVariable("n"), 1);
  assert.equal(zen.readVariable("down"), 0);
});

test("set_val writes the output, traces keep 32 bits for 1..3 and 16 bits for 4..6", () => {
  const zen = runCycles(
    "main { set_val(TRACE_1, 100000); set_val(TRACE_2, -5); set_val(TRACE_4, 70000); set_val(PS5_RX, 100); }",
  );
  assert.equal(zen.readTrace(1), 100000);
  assert.equal(zen.readTrace(2), -5);
  assert.equal(zen.readTrace(4), 70000 - SIXTEEN_BIT_RANGE);
  assert.equal(zen.readOutput("PS5_RX"), 100);
});

test("block_all_inputs zeroes the outputs for this cycle only", () => {
  const zen = boot("int on; main { if (on) block_all_inputs(); }");
  zen.press("PS5_CROSS");
  zen.step();
  assert.equal(zen.readOutput("PS5_CROSS"), 100);
  const alwaysBlocking = boot("main { block_all_inputs(); set_val(TRACE_1, 9); }");
  alwaysBlocking.press("PS5_CROSS");
  alwaysBlocking.step();
  assert.equal(alwaysBlocking.readOutput("PS5_CROSS"), 0);
  assert.equal(alwaysBlocking.readTrace(1), 9);
});

test("block, swap, sensitivity", () => {
  const zen = boot(`
    main {
      if (event_press(PS5_CROSS)) block(PS5_CROSS, 50);
      if (get_ival(PS5_L2)) swap(PS5_SQUARE, PS5_TRIANGLE);
      sensitivity(PS5_RX, NOT_USE, 50);
    }
  `);
  zen.press("PS5_CROSS");
  zen.step();
  assert.equal(zen.readOutput("PS5_CROSS"), 0);
  zen.run(60);
  assert.equal(zen.readOutput("PS5_CROSS"), 100);
  zen.press("PS5_L2");
  zen.press("PS5_SQUARE");
  zen.step();
  assert.equal(zen.readOutput("PS5_TRIANGLE"), 100);
  assert.equal(zen.readOutput("PS5_SQUARE"), 0);
  zen.setInput(requireValue(findConstantValue("PS5_RX")), 80);
  zen.step();
  assert.equal(zen.readOutput("PS5_RX"), 40);
});

test("SPVAR: get_pvar default, range check, set_pvar, slots as variables, power cycle", () => {
  const source = `
    int a; int b; int c; int slot;
    init {
      a = get_pvar(SPVAR_1, 0, 100, 25);
      slot = SPVAR_3;
      c = get_pvar(slot + 1, 0, 1000, 7);
    }
    main {
      if (event_press(PS5_CROSS)) { set_pvar(SPVAR_1, 60); set_pvar(slot + 1, 500); set_pvar(SPVAR_2, 9999); }
      b = get_pvar(SPVAR_2, 0, 100, -1);
    }
  `;
  const storage = createStorage();
  const zen = boot(source, { storage });
  zen.step();
  assert.equal(zen.readVariable("a"), 25);
  assert.equal(zen.readVariable("c"), 7);
  zen.tap("PS5_CROSS");
  assert.equal(zen.readVariable("b"), -1);
  const restarted = boot(source, { storage });
  restarted.step();
  assert.equal(restarted.readVariable("a"), 60);
  assert.equal(restarted.readVariable("c"), 500);
  const fresh = boot(source);
  fresh.step();
  assert.equal(fresh.readVariable("a"), 25);
});

test("set_pvar with a slot outside SPVAR_1..SPVAR_64 warns", () => {
  const zen = runCycles("int s = 5; main { set_pvar(s, 1); }");
  assert.ok(zen.warnings.some((warning) => /not SPVAR_1/.test(warning.message)));
});

test("BVAR stores 16-bit signed values and persists", () => {
  const source =
    "int r; main { if (event_press(PS5_CROSS)) set_bvar(10, 40000); r = get_bvar(10); }";
  const storage = createStorage();
  const zen = boot(source, { storage });
  zen.tap("PS5_CROSS");
  assert.equal(zen.readVariable("r"), 40000 - SIXTEEN_BIT_RANGE);
  const restarted = boot(source, { storage });
  restarted.step();
  assert.equal(restarted.readVariable("r"), 40000 - SIXTEEN_BIT_RANGE);
  assert.equal(boot("int r; main { r = get_bvar(1023); }").readVariable("r"), 0);
});

test("math and bit built-ins", () => {
  const zen = runCycles(`
    int v; int f; int r[16];
    main {
      r[0] = abs(-5); r[1] = min(3, 9); r[2] = max(3, 9); r[3] = clamp(150, -100, 100);
      r[4] = pow(2, 10); r[5] = isqrt(99); r[6] = inv(7);
      v = 0; set_bit(v, 3); set_bit(v, 0); clear_bit(v, 0); r[7] = v; r[8] = test_bit(v, 3); r[9] = test_bit(v, 2);
      f = 0; set_bits(f, 9, 4, 0x0F); r[10] = f; r[11] = get_bits(f, 4, 0x0F);
      r[12] = random(5, 5); r[13] = atan2(1, 1); r[14] = asin(5000); r[15] = tan(45);
    }
  `);
  assert.deepEqual(
    zen.readVariable("r"),
    [5, 3, 9, 100, 1024, 9, -7, 8, 1, 0, 0x90, 9, 5, 45, 30, 10000],
  );
});

test("bit built-ins with an index outside 0 to 31 touch no bit, as on the Zen", () => {
  const zen = runCycles(`
    int v; int below; int above; int far; int r[8];
    init { below = 0 - 1; above = 32; far = 40; }
    main {
      v = 0; set_bit(v, above); r[0] = v;
      v = 0; set_bit(v, below); r[1] = v;
      v = -1; clear_bit(v, above); r[2] = v;
      r[3] = test_bit(-1, above);
      v = 0; set_bits(v, 5, above, 7); r[4] = v;
      r[5] = get_bits(256, far, 255);
      r[6] = get_bits(-16, 28, 255);
      r[7] = get_bits(-1, above, 15);
    }
  `);
  assert.deepEqual(zen.readVariable("r"), [0, 0, -1, 0, 0, 0, 15, 0]);
});

test("random is deterministic and within its bounds", () => {
  const generateSequence = (): number[] => {
    const zen = boot("int r; main { r = random(0, 9); }");
    const outputs: number[] = [];
    for (let index = 0; index < 20; index++) {
      zen.step();
      outputs.push(readNumberVariable(zen, "r"));
    }
    return outputs;
  };
  assert.deepEqual(generateSequence(), generateSequence());
  assert.ok(generateSequence().every((value) => value >= 0 && value <= 9));
});

test("vm_tctrl changes the next cycle length", () => {
  const zen = boot("int t; main { t = get_rtime(); if (event_press(PS5_CROSS)) vm_tctrl(5); }");
  zen.step();
  assert.equal(zen.readVariable("t"), 10);
  zen.press("PS5_CROSS");
  zen.step();
  zen.step();
  assert.equal(zen.readVariable("t"), 15);
  zen.step();
  assert.equal(zen.readVariable("t"), 10);
});

test("cycleMilliseconds option sets the cycle length", () => {
  const zen = boot("int t; main { t = get_rtime(); }", { cycleMilliseconds: 4 });
  zen.step();
  assert.equal(zen.readVariable("t"), 4);
});

test("rumble and led values can be read by a script", () => {
  const zen = runCycles(`
    int r; int l;
    main {
      set_rumble(RUMBLE_A, 70); r = get_rumble(RUMBLE_A);
      set_led(LED_1, 1); l = get_led(LED_1);
    }
  `);
  assert.equal(zen.readVariable("r"), 70);
  assert.equal(zen.readVariable("l"), 1);
});

test("load_slot requests the slot", () => {
  const zen = boot("main { load_slot(2); }");
  assert.equal(zen.requestedSlot, undefined);
  zen.step();
  assert.equal(zen.requestedSlot, 2);
});

test("polar output and input", () => {
  const zen = boot(
    "int a; int rad; main { set_polar(POLAR_RS, 0, 32767); a = get_polar(POLAR_RS, POLAR_ANGLE); rad = get_polar(POLAR_RS, POLAR_RADIUS); }",
  );
  zen.step();
  assert.equal(zen.readOutput("PS5_RX"), 100);
  assert.equal(zen.readVariable("a"), 0);
  assert.equal(zen.readVariable("rad"), 32767);
});

test("adaptive trigger records can be set and compared", () => {
  const zen = runCycles(`
    const ps5adt P = { 1, 0, 128, 128, 64, 128, 192, 0, 0, 100, 0 };
    int same; int mode;
    main { adt_setx(PS5_R2, addr(P)); same = adt_cmp(PS5_R2, addr(P)); mode = get_adt(PS5_R2, PS5_ADT_MODE); }
  `);
  assert.equal(zen.readVariable("same"), 1);
  assert.equal(zen.readVariable("mode"), 1);
});

test("built-in arguments out of range at run time become warnings", () => {
  const zen = runCycles(
    "int x = 200; int y = 90; main { pixel_oled(x, 3, 1); rect_oled(100, 50, 40, 30, 1, 1); set_val(PS5_RX, x); }",
  );
  const text = zen.warnings.map((warning) => warning.message).join("\n");
  assert.match(text, /Argument 1 of 'pixel_oled' is 200, maximum is 127/);
  assert.match(text, /rect_oled .* past the 128x64 screen/);
  assert.match(text, /Argument 2 of 'set_val' is 200, maximum is 100/);
});

test("division by zero and bad shifts warn instead of crashing", () => {
  const zen = runCycles(
    "int a; int b; int r; main { r = 5 / a; r = 5 % a; r = 1 << b; b = 40; r = 1 << b; }",
  );
  assert.ok(zen.warnings.some((warning) => /Division by zero/.test(warning.message)));
  assert.ok(zen.warnings.some((warning) => /Shift amount 40/.test(warning.message)));
});

test("get reads variables and arrays, and rejects unknown names", () => {
  const zen = runCycles("int a = 3; int b[2]; main { b[1] = a; }");
  assert.equal(zen.readVariable("a"), 3);
  assert.deepEqual(zen.readVariable("b"), [0, 3]);
  assert.throws(() => zen.readVariable("nope"));
});

test("set_rumble in a combo step is held for the step and survives a reset_rumble in main", () => {
  const zen = boot(`
    main { if (event_press(PS5_CROSS)) combo_run(Buzz); reset_rumble(); }
    combo Buzz { set_rumble(RUMBLE_A, 80); wait(100); }
  `);
  zen.press("PS5_CROSS");
  zen.run(50);
  assert.equal(zen.rumble[0], 80);
  zen.run(100);
  assert.equal(zen.rumble[0], 0);
});
