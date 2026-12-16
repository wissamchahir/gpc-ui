const CONTROLLER_RULES = ["playstation", "ps5", "xbox"] as const;

export type ControllerRule = (typeof CONTROLLER_RULES)[number];

export type Visibility =
  | { readonly kind: "always" }
  | {
      readonly kind: "setting";
      readonly setting: string | null;
      readonly isOn: boolean;
      readonly hint: string;
    }
  | { readonly kind: "controller"; readonly controller: ControllerRule; readonly hint: string };

export const WAITING_FOR_SETTING: Visibility = {
  kind: "setting",
  setting: null,
  isOn: true,
  hint: "",
};

const NEGATION = "!";

const isControllerRule = (value: unknown): value is ControllerRule =>
  CONTROLLER_RULES.some((rule) => rule === value);

const readText = (value: unknown): string => (typeof value === "string" ? value : "");

export function readVisibility(values: Readonly<Record<string, unknown>>): Visibility {
  const when = readText(values["when"]);
  if (when !== "") {
    const isOff = when.startsWith(NEGATION);
    const setting = isOff ? when.slice(NEGATION.length) : when;
    return {
      kind: "setting",
      setting: setting === "" ? null : setting,
      isOn: !isOff,
      hint: readText(values["whenHelp"]),
    };
  }
  const only = values["only"];
  if (isControllerRule(only))
    return { kind: "controller", controller: only, hint: readText(values["onlyHelp"]) };
  return { kind: "always" };
}

export function writeVisibility(visibility: Visibility): Record<string, unknown> {
  const cleared = { when: undefined, whenHelp: undefined, only: undefined, onlyHelp: undefined };
  switch (visibility.kind) {
    case "always":
      return cleared;
    case "setting":
      return {
        ...cleared,
        when:
          visibility.setting === null
            ? undefined
            : `${visibility.isOn ? "" : NEGATION}${visibility.setting}`,
        whenHelp: visibility.hint || undefined,
      };
    case "controller":
      return { ...cleared, only: visibility.controller, onlyHelp: visibility.hint || undefined };
  }
}
