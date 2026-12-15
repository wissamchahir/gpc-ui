import { z } from "zod";
import { joinQuoted } from "../../../words/quoted-list.ts";
import { ONLY_KINDS } from "../../controls/device.ts";
import { markOwner } from "../owner-problem.ts";
import { allowText } from "../require/text.ts";

const WHEN_MESSAGE = markOwner(
  '"when" is the id of a setting, like "rapid_fire", or "!rapid_fire"',
);
export const ONLY_KINDS_MESSAGE = `"only" is ${joinQuoted(Object.keys(ONLY_KINDS))}: the controller the row needs`;
const ONLY_MESSAGE = markOwner(ONLY_KINDS_MESSAGE);
const ICON_MESSAGE = markOwner('"icon" is a name, or a list of rows, each a string of # and .');

export const commonShape = {
  when: z.string({ error: WHEN_MESSAGE }).min(1, { error: WHEN_MESSAGE }).optional(),
  whenHelp: allowText(),
  onlyHelp: allowText(),
  help: allowText(),
  icon: z
    .union([z.string(), z.array(z.string({ error: ICON_MESSAGE }))], { error: ICON_MESSAGE })
    .optional(),
  only: z.string({ error: ONLY_MESSAGE }).optional(),
};
