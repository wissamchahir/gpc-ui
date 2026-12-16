import type { Controller } from "./controller.ts";

type Button = { readonly value: string } & Readonly<Record<Controller, string>>;

export const BUTTONS: readonly Button[] = [
  { value: "L2", playstation: "L2", xbox: "LT" },
  { value: "R2", playstation: "R2", xbox: "RT" },
  { value: "L1", playstation: "L1", xbox: "LB" },
  { value: "R1", playstation: "R1", xbox: "RB" },
];
