export const LARGEST_SHIFT = 31;
const SHIFT_COUNT_BITS = 255;
export const BITS_PER_BYTE = 8;
const WORD_SIGN_SHIFT = 16;

export const TYPE_SIZES: Readonly<Record<string, number>> = {
  int8: 1,
  uint8: 1,
  int16: 2,
  uint16: 2,
  int32: 4,
};

export function extendWordSign(value: number): number {
  return (value << WORD_SIGN_SHIFT) >> WORD_SIGN_SHIFT;
}

export const clampInteger = (value: number, minimum: number, maximum: number): number =>
  value < minimum ? minimum : value > maximum ? maximum : value;

const isShiftedOut = (count: number): boolean => (count & SHIFT_COUNT_BITS) > LARGEST_SHIFT;

export const shiftLeft = (value: number, count: number): number =>
  isShiftedOut(count) ? 0 : value << count;

export const shiftRightLogical = (value: number, count: number): number =>
  isShiftedOut(count) ? 0 : value >>> count;

const shiftRight = (value: number, count: number): number =>
  value >> Math.min(count & SHIFT_COUNT_BITS, LARGEST_SHIFT);

export function foldUnaryOperation(operator: string, value: number): number {
  switch (operator) {
    case "-":
      return -value | 0;
    case "!":
      return value === 0 ? 1 : 0;
    case "~":
      return ~value;
    default:
      return value;
  }
}

export function foldBinaryOperation(
  operator: string,
  left: number,
  right: number,
): number | undefined {
  switch (operator) {
    case "+":
      return (left + right) | 0;
    case "-":
      return (left - right) | 0;
    case "*":
      return Math.imul(left, right);
    case "/":
      return right === 0 ? undefined : (left / right) | 0;
    case "%":
      return right === 0 ? undefined : (left % right) | 0;
    case "<<":
      return shiftLeft(left, right);
    case ">>":
      return shiftRight(left, right);
    case "&":
      return left & right;
    case "|":
      return left | right;
    case "^":
      return left ^ right;
    case "==":
      return left === right ? 1 : 0;
    case "!=":
      return left !== right ? 1 : 0;
    case "<":
      return left < right ? 1 : 0;
    case "<=":
      return left <= right ? 1 : 0;
    case ">":
      return left > right ? 1 : 0;
    case ">=":
      return left >= right ? 1 : 0;
    case "&&":
      return left !== 0 && right !== 0 ? 1 : 0;
    case "||":
      return left !== 0 || right !== 0 ? 1 : 0;
    case "^^":
      return (left !== 0) !== (right !== 0) ? 1 : 0;
    default:
      return undefined;
  }
}
