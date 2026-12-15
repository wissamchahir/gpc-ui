const XBOX_CONTROLLER = "xbox";
const XBOX_BUTTONS: Readonly<Record<string, string>> = {
  CROSS: "A",
  CIRCLE: "B",
  SQUARE: "X",
  TRIANGLE: "Y",
  L1: "LB",
  R1: "RB",
  L2: "LT",
  R2: "RT",
  L3: "LS",
  R3: "RS",
  OPTIONS: "MENU",
  SHARE: "VIEW",
};
const CONTROLLERS: readonly string[] = ["playstation", XBOX_CONTROLLER, "auto"];
export const isController = (value: unknown) =>
  typeof value === "string" && CONTROLLERS.includes(value);
export function translateControllerButtons(library: string, controller: unknown): string {
  if (controller !== XBOX_CONTROLLER) return library;
  return library
    .replace(/\bPS5_([A-Z0-9]+)\b/g, (_match, name: string) => `XB1_${XBOX_BUTTONS[name] ?? name}`)
    .replace(/\bASCII_PS_CROSS\b/g, "ASCII_UPPER_A")
    .replace(/\bASCII_PS_CIRCLE\b/g, "ASCII_UPPER_B");
}
