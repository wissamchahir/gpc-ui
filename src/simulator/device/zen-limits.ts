import { SIGNED_DOUBLE_WORD_MAXIMUM } from "../../gpc/integer/limits.ts";
import { GENERATED_CONSTANTS } from "../../gpc/constants.generated.ts";

export const IDENTIFIER_MAXIMUM = 59;
export const BUTTON_MAXIMUM = 50;
export const TIME_MAXIMUM = SIGNED_DOUBLE_WORD_MAXIMUM;

const TRACE_SLOT_SPAN = 6;
const { TRACE_1, TRACE_6 } = GENERATED_CONSTANTS;

export function isLimitedIdentifier(identifier: number): boolean {
  return (
    identifier >= 0 &&
    identifier <= BUTTON_MAXIMUM &&
    !(identifier >= TRACE_1 && identifier <= TRACE_6 + TRACE_SLOT_SPAN)
  );
}
