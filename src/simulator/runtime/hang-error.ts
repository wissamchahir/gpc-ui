type HangReason = "callStackOverflow" | "loopLimit";

const HANG_MESSAGES: Readonly<Record<HangReason, string>> = {
  callStackOverflow: "call stack overflow",
  loopLimit: "loop limit",
};

export const HANG_WARNINGS: Readonly<Record<HangReason, string>> = {
  callStackOverflow: "Call stack overflow",
  loopLimit: "Too many loop iterations in one cycle (assuming a hang)",
};

export class HangError extends Error {
  readonly reason: HangReason;

  constructor(reason: HangReason) {
    super(HANG_MESSAGES[reason]);
    this.reason = reason;
  }
}
