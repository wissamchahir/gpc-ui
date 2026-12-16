import type { ButtonMap } from "./button-map.ts";

type Assignment = {
  readonly role: string;
  readonly fallback: string;
  readonly button: string | null;
};

export function assignButton(map: ButtonMap, { role, fallback, button }: Assignment): ButtonMap {
  const others = Object.fromEntries(Object.entries(map).filter(([key]) => key !== role));
  return button === null || button === fallback ? others : { ...others, [role]: button };
}
