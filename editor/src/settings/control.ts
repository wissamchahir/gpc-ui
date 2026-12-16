import type { Property } from "../catalog/property.ts";
import type { Option } from "../design-system/option.ts";
import { isJsonObject, type Json, type JsonObject } from "../document/json.ts";
import { OPEN_BUTTONS } from "../screen/buttons.ts";
import { formatOptionLabel } from "./label.ts";

const SLIDER_SPAN_LIMIT = 10000;
const TOGGLE_LIMIT = 4;
const TOGGLE_CHARACTERS = 18;
const BOUNDED_BY_NODE: ReadonlySet<string> = new Set(["default", "step", "low", "high"]);
const DEFAULT_STEP = 1;
const SECONDS_STEP = 0.1;
const SECONDS_KEY = "seconds";
const STEP_KEY = "step";
const MINIMUM_STEP = 1;
const OPEN_KEY = "open";

export type Control =
  | { readonly kind: "switch" }
  | { readonly kind: "toggles"; readonly options: readonly Option<string>[] }
  | { readonly kind: "select"; readonly options: readonly Option<string>[] }
  | {
      readonly kind: "slider";
      readonly minimum: number;
      readonly maximum: number;
      readonly step: number;
    }
  | {
      readonly kind: "number";
      readonly minimum: number | undefined;
      readonly maximum: number | undefined;
      readonly step: number;
    }
  | { readonly kind: "text" }
  | { readonly kind: "list" }
  | { readonly kind: "structure" };

const toOptions = (values: readonly string[]): readonly Option<string>[] =>
  values.map((value) => ({ value, label: formatOptionLabel(value) }));

function chooseChoice(options: readonly string[]): Control {
  const isShort = options.length <= TOGGLE_LIMIT && options.join("").length <= TOGGLE_CHARACTERS;
  return { kind: isShort ? "toggles" : "select", options: toOptions(options) };
}

type Bounds = { readonly minimum: number | undefined; readonly maximum: number | undefined };

function readNodeBounds(key: string, node: JsonObject | null, own: Bounds): Bounds {
  const minimum = node?.["minimum"];
  const maximum = node?.["maximum"];
  if (!BOUNDED_BY_NODE.has(key) || typeof minimum !== "number" || typeof maximum !== "number")
    return own;
  if (key === STEP_KEY)
    return { minimum: MINIMUM_STEP, maximum: Math.max(MINIMUM_STEP, maximum - minimum) };
  return { minimum, maximum };
}

function chooseNumber(
  key: string,
  property: Extract<Property, { kind: "number" }>,
  node: JsonObject | null,
): Control {
  const step = !property.isInteger && key === SECONDS_KEY ? SECONDS_STEP : DEFAULT_STEP;
  const { minimum, maximum } = readNodeBounds(key, node, property);
  if (minimum !== undefined && maximum !== undefined && maximum - minimum <= SLIDER_SPAN_LIMIT)
    return { kind: "slider", minimum, maximum, step };
  return { kind: "number", minimum, maximum, step };
}

export function chooseControl(key: string, property: Property, node: Json | undefined): Control {
  const value = isJsonObject(node) ? node[key] : undefined;
  if (key === OPEN_KEY && (property.kind === "text" || property.kind === "choice"))
    return chooseChoice(OPEN_BUTTONS);
  switch (property.kind) {
    case "boolean":
      return { kind: "switch" };
    case "choice":
      if (property.canHoldStructure && typeof value === "object" && value !== null)
        return { kind: "structure" };
      return chooseChoice(property.options);
    case "number":
      return chooseNumber(key, property, isJsonObject(node) ? node : null);
    case "text":
      return { kind: "text" };
    case "list":
      return { kind: "list" };
    case "structure":
    case "hidden":
      return { kind: "structure" };
    default: {
      const unhandled: never = property;
      return unhandled;
    }
  }
}

export function readShownValue(
  key: string,
  property: Property,
  node: Json | undefined,
): Json | undefined {
  const own = isJsonObject(node) ? node[key] : undefined;
  if (own !== undefined) return own;
  if (property.kind === "hidden") return undefined;
  if (property.defaultValue !== undefined) return property.defaultValue;
  return property.kind === "boolean" ? false : undefined;
}

export function readStoredSwitch(
  key: string,
  property: Property,
  isChecked: boolean,
): boolean | undefined {
  return isChecked === readShownValue(key, property, undefined) ? undefined : isChecked;
}
