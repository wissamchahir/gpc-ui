import { z } from "zod";
import { buildStrictObject } from "./strict-object.ts";

export const describeUnknownControlButton = (button: string) =>
  `"${button}" isn't a button the Zen has. Use a name like "CROSS", "R1" or "UP".`;

const requireButtonName = () =>
  z
    .string({
      error: (issue) => describeUnknownControlButton(String(issue.input)),
    })
    .optional();

export const controlsSchema = buildStrictObject(
  {
    menu: requireButtonName(),
    up: requireButtonName(),
    down: requireButtonName(),
    left: requireButtonName(),
    right: requireButtonName(),
    accept: requireButtonName(),
    back: requireButtonName(),
    previous: requireButtonName(),
    next: requireButtonName(),
    reset: requireButtonName(),
    extra: requireButtonName(),
  },
  "Pick a button for each control.",
);

export type ControlRole = keyof z.infer<typeof controlsSchema>;

const isControlRole = (key: string): key is ControlRole => key in controlsSchema.shape;

export const CONTROL_ROLES: readonly ControlRole[] = Object.keys(controlsSchema.shape).filter(
  isControlRole,
);
