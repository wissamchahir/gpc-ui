import { z } from "zod";
import { formatQuotedList } from "../words/quoted-list.ts";
import { chooseFrom } from "../menu/schema/choose.ts";
import { fullLookShape } from "../menu/schema/full-look.ts";
import { buildStrictObject } from "../menu/schema/strict-object.ts";

const TOAST_LOOKS = ["bar", "top", "center", "full"] as const;

export type ToastLook = (typeof TOAST_LOOKS)[number];

const LOOK_MESSAGE = `use ${formatQuotedList(TOAST_LOOKS)}`;

const TOAST_MESSAGE = `${LOOK_MESSAGE}, or an object like { "look": "full", "anchor": "center" }`;

export const toastSchema = z.union(
  [
    chooseFrom(TOAST_LOOKS, TOAST_MESSAGE),
    buildStrictObject(
      { look: chooseFrom(TOAST_LOOKS).optional(), ...fullLookShape },
      TOAST_MESSAGE,
    ),
  ],
  { error: TOAST_MESSAGE },
);
