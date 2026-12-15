import { z } from "zod";
import { markOwner } from "./owner-problem.ts";
import { buildStrictObject } from "./strict-object.ts";

export const describeUnknownControlButton = (role: string, button: string) =>
  `"${role}": "${button}" isn't a button; use a name like "CROSS", "R1" or "UP"`;

const requireButtonName = (name: string) =>
  z
    .string({
      error: (issue) => markOwner(describeUnknownControlButton(name, String(issue.input))),
    })
    .optional();

export const controlsSchema = buildStrictObject(
  {
    menu: requireButtonName("menu"),
    up: requireButtonName("up"),
    down: requireButtonName("down"),
    left: requireButtonName("left"),
    right: requireButtonName("right"),
    accept: requireButtonName("accept"),
    back: requireButtonName("back"),
    previous: requireButtonName("previous"),
    next: requireButtonName("next"),
    reset: requireButtonName("reset"),
    extra: requireButtonName("extra"),
  },
  'is an object: what the menu reads a button for, and the button, like { "accept": "CIRCLE", "back": "CROSS" }',
);

export type ControlRole = keyof z.infer<typeof controlsSchema>;

const isControlRole = (key: string): key is ControlRole => key in controlsSchema.shape;

export const CONTROL_ROLES: readonly ControlRole[] = Object.keys(controlsSchema.shape).filter(
  isControlRole,
);
