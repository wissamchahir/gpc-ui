import { clampInteger, extendWordSign } from "../../gpc/integer/arithmetic.ts";
import {
  findSetValueSpecification,
  findSpecificationViolation,
  formatViolationMessage,
  isSetValueValue,
  isUncheckedBuiltin,
} from "../../gpc/builtins.ts";
import type { ArgumentSpecification } from "../../gpc/builtins.ts";
import { HANG_WARNINGS, HangError } from "./hang-error.ts";
import { findConstantValue } from "../device/constants.ts";
import { GENERATED_CONSTANTS } from "../../gpc/constants.generated.ts";
import { IDENTIFIER_MAXIMUM, isLimitedIdentifier } from "../device/zen-limits.ts";
import type { Diagnostic } from "../../gpc/diagnostics.ts";
import { Oled } from "../display/oled.ts";
import type { Program } from "../program.ts";

export interface Storage {
  readonly spvar: Map<number, number>;
  readonly bvar: Map<number, number>;
}

export function createStorage(): Storage {
  return { spvar: new Map(), bvar: new Map() };
}

export interface ZenOptions {
  readonly storage?: Storage | undefined;
  readonly cycleMilliseconds?: number;
  readonly seed?: number;
}

const IDENTIFIER_COUNT = IDENTIFIER_MAXIMUM + 1;
const { TRACE_1, TRACE_4, TRACE_6 } = GENERATED_CONSTANTS;
const WORK_LIMIT = 100000;
const WARNING_LIMIT = 1000;
const COMBO_STEP_LIMIT = 1000;
const STACK_SIZE = 8192;
const RUMBLE_MOTOR_COUNT = 6;
const LED_COUNT = 4;
const LIGHTBAR_LENGTH = 8;
const ADT_LENGTH = 11;
const NEVER_RELEASED_AT = -1e6;
const DEFAULT_CONTROLLER = 7;
const DEFAULT_BATTERY = 10;
const DEFAULT_CYCLE_MILLISECONDS = 10;
const DEFAULT_TAP_MILLISECONDS = 50;
const DEFAULT_SEED = 0x2545f491;
const INPUT_MAXIMUM = 100;
const TRACE_COUNT = 6;
const RANDOM_INCREMENT = 0x6d2b79f5;
const RANDOM_DIVISOR = 4294967296;
const RANDOM_FIRST_SHIFT = 15;
const RANDOM_SECOND_SHIFT = 7;
const RANDOM_THIRD_SHIFT = 14;
const RANDOM_FIRST_MIX = 61;

function createComboRun(): ComboRun {
  return { isRunning: false, isSuspended: false, frames: [] };
}

interface Frame {
  combo: number;
  programCounter: number;
  isWaiting: boolean;
  isSkipping: boolean;
  remaining: number;
  assignments: Assignment[];
  steps: number;
}
type Assignment =
  | { readonly kind: "input"; readonly identifier: number; readonly value: number }
  | { readonly kind: "rumble"; readonly motor: number; readonly value: number };
type StepOutcome = "pushed" | "waiting" | "finished";
type ComboStep = Program["combos"][number]["steps"][number];
interface ComboRun {
  isRunning: boolean;
  isSuspended: boolean;
  frames: Frame[];
}

export class Zen {
  readonly program: Program;
  readonly storage: Storage;
  readonly display = new Oled();
  readonly oled: Uint8Array = this.display.pixels;
  readonly rumble: number[] = new Array<number>(RUMBLE_MOTOR_COUNT).fill(0);
  readonly warnings: Diagnostic[] = [];
  readonly pvarWrites: number[] = [];

  readonly memory: Int32Array;
  readonly stack = new Int32Array(STACK_SIZE);
  stackPointer = 0;
  framePointer = 0;
  returnValue = 0;
  depth = 0;
  work = 0;

  now = 0;
  lastCycleMilliseconds = 0;
  nextOffset = 0;
  readonly rawValues = new Int32Array(IDENTIFIER_COUNT);
  readonly inputValues = new Int32Array(IDENTIFIER_COUNT);
  readonly outputValues = new Int32Array(IDENTIFIER_COUNT);
  readonly lastOutputValues = new Int32Array(IDENTIFIER_COUNT);
  readonly pressEvents = new Uint8Array(IDENTIFIER_COUNT);
  readonly releaseEvents = new Uint8Array(IDENTIFIER_COUNT);
  readonly changedAt = new Float64Array(IDENTIFIER_COUNT);
  readonly releasedAt = new Float64Array(IDENTIFIER_COUNT).fill(NEVER_RELEASED_AT);
  readonly blockUntil = new Float64Array(IDENTIFIER_COUNT);
  private readonly previousActive = new Uint8Array(IDENTIFIER_COUNT);

  readonly leds = new Int32Array(LED_COUNT);
  readonly lightbar = new Int32Array(LIGHTBAR_LENGTH);
  ledBlinks = 0;
  ledBlinksEndAt = 0;
  controller = DEFAULT_CONTROLLER;
  slot = 1;
  battery = DEFAULT_BATTERY;
  requestedSlot: number | undefined;
  private readonly adts = new Map<number, Int32Array>();

  private readonly baseCycleMilliseconds: number;
  private isStarted = false;
  private readonly combos: ComboRun[];
  private recording: Assignment[] | null = null;
  private lastLine = 0;
  private lastColumn = 0;
  private readonly warned = new Set<string>();
  private seed: number;

  constructor(program: Program, options: ZenOptions = {}) {
    this.program = program;
    this.storage = options.storage ?? createStorage();
    this.baseCycleMilliseconds = options.cycleMilliseconds ?? DEFAULT_CYCLE_MILLISECONDS;
    this.seed = options.seed ?? DEFAULT_SEED;
    this.memory = Int32Array.from(program.initialMemory);
    this.combos = program.combos.map(createComboRun);
  }

  setInput(identifier: number, value: number): void {
    if (identifier < 0 || identifier >= IDENTIFIER_COUNT)
      throw new RangeError(`Unknown identifier ${identifier}`);
    this.rawValues[identifier] = clampInteger(Math.trunc(value), -INPUT_MAXIMUM, INPUT_MAXIMUM);
  }

  private resolveIdentifier(name: string): number {
    const identifier = findConstantValue(name);
    if (identifier === undefined) throw new Error(`Unknown constant '${name}'`);
    return identifier;
  }

  press(name: string): void {
    this.setInput(this.resolveIdentifier(name), INPUT_MAXIMUM);
  }
  release(name: string): void {
    this.setInput(this.resolveIdentifier(name), 0);
  }

  tap(name: string, holdMilliseconds = DEFAULT_TAP_MILLISECONDS): void {
    this.press(name);
    this.run(holdMilliseconds);
    this.release(name);
    this.step();
  }

  run(milliseconds: number): void {
    const end = this.now + milliseconds;
    while (this.now < end) this.step();
  }

  step(): void {
    this.work = 0;
    this.resetCallState();
    if (!this.isStarted) {
      this.isStarted = true;
      this.lastCycleMilliseconds = this.baseCycleMilliseconds;
      this.inputValues.fill(0);
      this.guard(() => {
        for (const initialize of this.program.initializers) initialize(this);
      });
    }
    const cycleMilliseconds = Math.max(1, this.baseCycleMilliseconds + this.nextOffset);
    this.nextOffset = 0;
    this.lastCycleMilliseconds = cycleMilliseconds;
    this.now += cycleMilliseconds;

    for (let identifier = 0; identifier < IDENTIFIER_COUNT; identifier++) {
      const isActive = this.rawValues[identifier] !== 0;
      const wasActive = this.previousActive[identifier] === 1;
      this.pressEvents[identifier] = isActive && !wasActive ? 1 : 0;
      this.releaseEvents[identifier] = !isActive && wasActive ? 1 : 0;
      if (isActive !== wasActive) {
        this.changedAt[identifier] = this.now;
        if (!isActive) this.releasedAt[identifier] = this.now;
      }
      this.previousActive[identifier] = isActive ? 1 : 0;
    }
    this.inputValues.set(this.rawValues);
    for (let identifier = TRACE_1; identifier < TRACE_1 + TRACE_COUNT; identifier++)
      this.inputValues[identifier] = 0;

    this.work = 0;
    this.resetCallState();
    this.guard(() => {
      for (const main of this.program.mains) main(this);
    });
    this.guard(() => this.runCombos(cycleMilliseconds));

    this.finishReport();
  }

  private guard(body: () => void): void {
    try {
      body();
    } catch (error) {
      if (error instanceof HangError)
        this.warn(
          `${HANG_WARNINGS[error.reason]}; the rest of this cycle was skipped`,
          this.lastLine,
          this.lastColumn,
        );
      else throw error;
    } finally {
      this.recording = null;
      this.resetCallState();
    }
  }

  private resetCallState(): void {
    this.stackPointer = 0;
    this.framePointer = 0;
    this.depth = 0;
  }

  private finishReport(): void {
    this.outputValues.set(this.inputValues);
    for (const [identifier, blockedUntil] of this.blockUntil.entries())
      if (this.now < blockedUntil) this.outputValues[identifier] = 0;
    const before = this.outputValues.slice();
    for (const remap of this.program.remaps) this.outputValues[remap.from] = 0;
    for (const remap of this.program.remaps) this.outputValues[remap.to] = before[remap.from] ?? 0;
    for (const identifier of this.program.unmaps) this.outputValues[identifier] = 0;
    this.lastOutputValues.set(this.outputValues);
  }

  tick(): void {
    if (++this.work > WORK_LIMIT) throw new HangError("loopLimit");
  }

  warn(message: string, line: number, column: number): void {
    const key = `${message}|${line}|${column}`;
    if (this.warned.has(key) || this.warnings.length >= WARNING_LIMIT) return;
    this.warned.add(key);
    this.warnings.push({ severity: "warning", message, line, column });
  }

  checkArguments(
    name: string,
    specifications: readonly ArgumentSpecification[],
    values: readonly number[],
    line: number,
    column: number,
  ): void {
    this.lastLine = line;
    this.lastColumn = column;
    if (isUncheckedBuiltin(name)) return;
    for (const [index, declaredSpecification] of specifications.entries()) {
      if (declaredSpecification.isCombo || declaredSpecification.isLvalue) continue;
      const value = values[index];
      if (value === undefined) continue;
      const specification = isSetValueValue(name, index)
        ? findSetValueSpecification(values[0] ?? Number.NaN)
        : declaredSpecification;
      if (!specification) continue;
      const violation = findSpecificationViolation(specification, value);
      if (violation)
        this.warn(
          formatViolationMessage(index, name, specification, value, violation),
          line,
          column,
        );
    }
  }

  setOutput(identifier: number, value: number): void {
    if (identifier < 0 || identifier >= IDENTIFIER_COUNT) return;
    let output = value | 0;
    if (identifier >= TRACE_4 && identifier <= TRACE_6) output = extendWordSign(output);
    else if (isLimitedIdentifier(identifier))
      output = clampInteger(output, -INPUT_MAXIMUM, INPUT_MAXIMUM);
    this.inputValues[identifier] = output;
    if (this.recording) this.recording.push({ kind: "input", identifier, value: output });
  }

  getAdt(trigger: number): Int32Array {
    let adt = this.adts.get(trigger);
    if (!adt) {
      adt = new Int32Array(ADT_LENGTH);
      this.adts.set(trigger, adt);
    }
    return adt;
  }

  generateRandom(): number {
    this.seed = (this.seed + RANDOM_INCREMENT) | 0;
    let mixed = Math.imul(this.seed ^ (this.seed >>> RANDOM_FIRST_SHIFT), 1 | this.seed);
    mixed =
      (mixed + Math.imul(mixed ^ (mixed >>> RANDOM_SECOND_SHIFT), RANDOM_FIRST_MIX | mixed)) ^
      mixed;
    return ((mixed ^ (mixed >>> RANDOM_THIRD_SHIFT)) >>> 0) / RANDOM_DIVISOR;
  }

  forEachCombo(visit: (index: number) => void): void {
    this.combos.forEach((_, index) => visit(index));
  }
  readComboState(index: number): ComboRun {
    return this.combos[index] ?? createComboRun();
  }

  private startFrame(combo: number): Frame {
    return {
      combo,
      programCounter: 0,
      isWaiting: false,
      isSkipping: false,
      remaining: 0,
      assignments: [],
      steps: 0,
    };
  }

  runCombo(index: number): void {
    const combo = this.combos[index];
    if (!combo || combo.isRunning) return;
    this.startCombo(combo, index);
  }

  restartCombo(index: number): void {
    const combo = this.combos[index];
    if (!combo) return;
    this.startCombo(combo, index);
  }

  private startCombo(combo: ComboRun, index: number): void {
    combo.isRunning = true;
    combo.isSuspended = false;
    combo.frames = [this.startFrame(index)];
  }

  stopCombo(index: number): void {
    const combo = this.combos[index];
    if (!combo) return;
    combo.isRunning = false;
    combo.isSuspended = false;
    combo.frames = [];
  }

  suspendCombo(index: number): void {
    const combo = this.combos[index];
    if (combo?.isRunning) combo.isSuspended = true;
  }

  resumeCombo(index: number): void {
    const combo = this.combos[index];
    if (combo) combo.isSuspended = false;
  }

  readComboCurrentStep(index: number): number {
    const combo = this.combos[index];
    const [firstFrame] = combo?.frames ?? [];
    if (!combo || !combo.isRunning || !firstFrame) return 0;
    return Math.max(0, firstFrame.steps - 1);
  }

  readComboTimeLeft(index: number): number {
    const combo = this.combos[index];
    const lastFrame = combo?.frames.at(-1);
    if (!combo || !combo.isRunning || !lastFrame) return 0;
    return lastFrame.isWaiting ? Math.max(0, lastFrame.remaining) : 0;
  }

  private runCombos(cycleMilliseconds: number): void {
    for (const combo of this.combos) {
      if (combo.isRunning && !combo.isSuspended) this.advanceCombo(combo, cycleMilliseconds);
    }
  }

  private advanceCombo(combo: ComboRun, cycleMilliseconds: number): void {
    for (let iteration = 0; iteration < COMBO_STEP_LIMIT; iteration++) {
      const frame = combo.frames.at(-1);
      if (!frame) {
        combo.isRunning = false;
        return;
      }
      const definition = this.program.combos[frame.combo];
      if (!definition) throw new Error(`Combo ${frame.combo} has no definition`);
      const steps = definition.steps;
      if (frame.isWaiting) {
        if (frame.isSkipping) frame.isSkipping = false;
        else frame.remaining -= cycleMilliseconds;
        if (frame.remaining > 0) {
          this.applyAssigns(frame.assignments);
          return;
        }
        frame.isWaiting = false;
        frame.assignments = [];
      }
      const outcome = this.runSteps(combo, frame, steps);
      if (outcome === "pushed") continue;
      if (outcome === "waiting") {
        if (frame.remaining > 0) {
          this.applyAssigns(frame.assignments);
          return;
        }
        frame.isWaiting = false;
        frame.assignments = [];
        continue;
      }
      combo.frames.pop();
      if (combo.frames.length === 0) {
        combo.isRunning = false;
        return;
      }
    }
    this.warn("Combo made no progress in one cycle", this.lastLine, this.lastColumn);
  }

  private runSteps(combo: ComboRun, frame: Frame, steps: readonly ComboStep[]): StepOutcome {
    while (frame.programCounter < steps.length) {
      const step = steps[frame.programCounter++];
      if (!step) break;
      if (step.kind === "execute") {
        this.recording = frame.assignments;
        try {
          step.run(this);
        } finally {
          this.recording = null;
        }
      } else if (step.kind === "wait") {
        frame.remaining = Math.max(0, step.milliseconds(this));
        frame.isWaiting = true;
        frame.isSkipping = false;
        frame.steps++;
        return "waiting";
      } else {
        combo.frames.push(this.startFrame(step.combo));
        return "pushed";
      }
    }
    return "finished";
  }

  recordRumble(motor: number, value: number): void {
    if (this.recording) this.recording.push({ kind: "rumble", motor, value });
  }

  private applyAssigns(assignments: readonly Assignment[]): void {
    for (const assignment of assignments) {
      switch (assignment.kind) {
        case "rumble":
          this.rumble[assignment.motor] = assignment.value;
          break;
        case "input":
          this.inputValues[assignment.identifier] = assignment.value;
          break;
        default:
          assignment satisfies never;
      }
    }
  }

  readOutput(identifier: number | string): number {
    const resolved =
      typeof identifier === "string" ? this.resolveIdentifier(identifier) : identifier;
    return this.outputValues[resolved] ?? 0;
  }

  readTrace(traceNumber: 1 | 2 | 3 | 4 | 5 | 6): number {
    return this.outputValues[TRACE_1 + traceNumber - 1] ?? 0;
  }

  readVariable(name: string): number | number[] {
    const entry = this.program.variables.get(name);
    if (!entry) throw new Error(`No variable named '${name}'`);
    if (entry.size === null) return this.memory[entry.slot] ?? 0;
    return Array.from(this.memory.slice(entry.slot, entry.slot + entry.size));
  }

  readScreenText(): string[] {
    return this.display.readSortedText();
  }
  readScreenAscii(): string {
    return this.display.readAscii();
  }
}
