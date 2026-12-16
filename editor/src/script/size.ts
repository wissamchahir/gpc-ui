import { ZEN_LIMITS } from "gpc-ui/simulator/budget.ts";

const BYTES_PER_KILOBYTE = 1024;
const KILOBYTE_DIGITS = 1;
const PERCENT = 100;
const DANGER_SHARE = 0.9;
const NUMBER_LOCALE = "en-US";

export type ScriptSize = {
  readonly text: string;
  readonly percent: string;
  readonly exact: string;
  readonly isDanger: boolean;
  readonly bytes: number;
  readonly maximum: number;
};

export function describeScriptSize(bytes: number): ScriptSize {
  const maximum = ZEN_LIMITS.bytecode;
  const share = bytes / maximum;
  return {
    text: `${(bytes / BYTES_PER_KILOBYTE).toFixed(KILOBYTE_DIGITS)} KB`,
    percent: `${Math.round(share * PERCENT)}%`,
    exact: `${bytes.toLocaleString(NUMBER_LOCALE)} of ${maximum.toLocaleString(NUMBER_LOCALE)} bytes`,
    isDanger: share >= DANGER_SHARE,
    bytes: Math.min(bytes, maximum),
    maximum,
  };
}
