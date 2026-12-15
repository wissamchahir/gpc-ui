import type { z } from "zod";
import { formatQuotedList } from "../../words/quoted-list.ts";
import { chooseFrom } from "./choose.ts";

export const THENS = ["stay", "back", "home", "close"] as const;
export type Then = (typeof THENS)[number];

export const chooseThen = () =>
  chooseFrom(
    [...THENS, "main"],
    `use ${formatQuotedList(THENS)}: stay on the screen, go back one, go to the first screen, or close the menu`,
  );

export type ThenFile = z.infer<ReturnType<typeof chooseThen>>;
