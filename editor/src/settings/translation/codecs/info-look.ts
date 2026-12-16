import type { Json } from "../../../document/json.ts";
import type { Codec } from "../codec.ts";

const LOOK_KEY = "look";
const MINIMUM_KEY = "minimum";
const MAXIMUM_KEY = "maximum";
const BAR_KEY = "bar";
const ON_OFF_KEY = "onOff";
const PLAIN = "plain";
const BAR = "bar";
const ON_OFF = "onOff";
const DEFAULT_BAR_MINIMUM = 0;
const DEFAULT_BAR_MAXIMUM = 100;

const readBar = (value: Json | undefined): readonly [number, number] | null => {
  if (!Array.isArray(value) || value.length !== 2) return null;
  const [minimum, maximum] = value;
  return typeof minimum === "number" && typeof maximum === "number" ? [minimum, maximum] : null;
};

const readNumber = (value: unknown): number | undefined =>
  typeof value === "number" ? value : undefined;

export const INFO_LOOK_CODEC: Codec = {
  specKeys: [LOOK_KEY, MINIMUM_KEY, MAXIMUM_KEY],
  fileKeys: [LOOK_KEY, MINIMUM_KEY, MAXIMUM_KEY, BAR_KEY, ON_OFF_KEY],
  read: (node) => {
    const bar = readBar(node[BAR_KEY]);
    if (bar !== null) return { [LOOK_KEY]: BAR, [MINIMUM_KEY]: bar[0], [MAXIMUM_KEY]: bar[1] };
    const range = { [MINIMUM_KEY]: node[MINIMUM_KEY], [MAXIMUM_KEY]: node[MAXIMUM_KEY] };
    if (node[ON_OFF_KEY] === true) return { ...range, [LOOK_KEY]: ON_OFF };
    return { ...range, [LOOK_KEY]: node[LOOK_KEY] };
  },
  write: ({ before, changes }) => {
    const after = { ...before, ...changes };
    const look = after[LOOK_KEY] ?? PLAIN;
    const minimum = readNumber(after[MINIMUM_KEY]);
    const maximum = readNumber(after[MAXIMUM_KEY]);
    const cleared = {
      [LOOK_KEY]: undefined,
      [MINIMUM_KEY]: undefined,
      [MAXIMUM_KEY]: undefined,
      [BAR_KEY]: undefined,
      [ON_OFF_KEY]: undefined,
    };
    if (look === BAR)
      return {
        ...cleared,
        [BAR_KEY]: [minimum ?? DEFAULT_BAR_MINIMUM, maximum ?? DEFAULT_BAR_MAXIMUM],
      };
    if (look === ON_OFF) return { ...cleared, [ON_OFF_KEY]: true };
    return {
      ...cleared,
      [LOOK_KEY]: look === PLAIN ? undefined : String(look),
      [MINIMUM_KEY]: minimum,
      [MAXIMUM_KEY]: maximum,
    };
  },
};
