import { formatQuotedList } from "../words/quoted-list.ts";
import { requireFlagAtKey } from "../menu/schema/flag.ts";
import { chooseFrom } from "../menu/schema/choose.ts";
import { requireSettingId } from "../menu/schema/require/setting-id.ts";
import { markOwner } from "../menu/schema/owner-problem.ts";
import { rejectKeysWhen } from "../menu/schema/reject/keys.ts";
import { buildStrictObject } from "../menu/schema/strict-object.ts";
import { allowText, requireText } from "../menu/schema/require/text.ts";
import { chooseThen } from "../menu/schema/then.ts";
import { commonShape } from "../menu/schema/item/common.ts";

const ACTION_DOS = ["reset", "close"] as const;

const actionShape = {
  ...commonShape,
  action: requireText(),
  id: requireSettingId().optional(),
  do: chooseFrom(
    ACTION_DOS,
    markOwner(
      `"do" can be ${formatQuotedList(ACTION_DOS)}; leave it out for your own action and give an "id"`,
    ),
  ).optional(),
  confirm: allowText(),
  hold: requireFlagAtKey("hold").optional(),
  then: chooseThen().optional(),
};

const ACTION_KEYS: readonly string[] = Object.keys(actionShape);

const OWN_ACTION_KEYS: readonly string[] = ["id"];

export const actionSchema = buildStrictObject(actionShape).superRefine(
  rejectKeysWhen(
    (item) => item.do !== undefined,
    OWN_ACTION_KEYS,
    ACTION_KEYS.filter((key) => !OWN_ACTION_KEYS.includes(key)),
  ),
);
