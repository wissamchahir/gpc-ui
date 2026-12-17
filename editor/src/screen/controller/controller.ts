export type Controller =
  | { readonly kind: "missing" }
  | { readonly kind: "supported"; readonly name: string }
  | { readonly kind: "unsupported" };

export type GamepadIdentity = Pick<Gamepad, "id" | "mapping">;

const STANDARD_MAPPING = "standard";
const MISSING: Controller = { kind: "missing" };
const UNSUPPORTED: Controller = { kind: "unsupported" };

const MODELS = [
  { pattern: /dualsense|054c.*0(ce6|df2)/i, name: "DualSense" },
  { pattern: /dualshock|054c.*0(5c4|9cc)/i, name: "DualShock 4" },
  { pattern: /054c|playstation/i, name: "PlayStation controller" },
  { pattern: /045e|xbox|xinput/i, name: "Xbox controller" },
] as const;

export function readController(gamepad: GamepadIdentity | null): Controller {
  if (gamepad === null) return MISSING;
  if (gamepad.mapping !== STANDARD_MAPPING) return UNSUPPORTED;
  const model = MODELS.find(({ pattern }) => pattern.test(gamepad.id));
  return model === undefined ? UNSUPPORTED : { kind: "supported", name: model.name };
}

export function isSameController(first: Controller, second: Controller): boolean {
  if (first.kind === "supported" && second.kind === "supported") return first.name === second.name;
  return first.kind === second.kind;
}
