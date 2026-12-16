import { z } from "zod";
import { formatQuotedList } from "../../../words/quoted-list.ts";
import { ONLY_KINDS } from "../../controls/device.ts";
import { allowText } from "../require/text.ts";

const WHEN_MESSAGE = "Pick the setting that decides when the row shows.";
export const ONLY_KINDS_MESSAGE = `Pick one of ${formatQuotedList(Object.keys(ONLY_KINDS))}.`;
const ICON_MESSAGE = "Use an icon name, or rows of # (lit) and . (dark).";

export const commonShape = {
  when: z.string({ error: WHEN_MESSAGE }).min(1, { error: WHEN_MESSAGE }).optional(),
  whenHelp: allowText(),
  onlyHelp: allowText(),
  help: allowText(),
  icon: z
    .union([z.string(), z.array(z.string({ error: ICON_MESSAGE }))], { error: ICON_MESSAGE })
    .optional(),
  only: z.string({ error: ONLY_KINDS_MESSAGE }).optional(),
};
