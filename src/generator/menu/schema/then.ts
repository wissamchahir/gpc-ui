import type { z } from "zod";
import { chooseFrom, describeChoices } from "./choose.ts";

export const THENS = ["stay", "back", "home", "close"] as const;
export type Then = (typeof THENS)[number];

export const chooseThen = () => chooseFrom([...THENS, "main"], describeChoices(THENS));

export type ThenFile = z.infer<ReturnType<typeof chooseThen>>;
