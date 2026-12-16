import type { Codec } from "./codec.ts";
import { ACTION_TYPE_CODEC } from "./codecs/action-type.ts";
import { createChoiceSwitchCodec } from "./codecs/choice-switch.ts";
import { createDefaultOnSwitchCodec } from "./codecs/default-on-switch.ts";
import { FOLD_CODEC } from "./codecs/fold.ts";
import { createHomeAliasCodec } from "./codecs/home-alias.ts";
import { INFO_LOOK_CODEC } from "./codecs/info-look.ts";
import { LAYOUT_CODEC } from "./codecs/layout.ts";
import { createObjectChoiceCodec } from "./codecs/object-choice.ts";
import { ROLL_CODEC } from "./codecs/roll.ts";
import { createZeroIsOffCodec } from "./codecs/zero-is-off.ts";

const SCREEN_CODECS: readonly Codec[] = [LAYOUT_CODEC, createZeroIsOffCodec("columns")];

const SCRIPT_CODECS: readonly Codec[] = [
  createDefaultOnSwitchCodec("title", false),
  createDefaultOnSwitchCodec("fastStep", false),
  createDefaultOnSwitchCodec("pageJump", false),
  createDefaultOnSwitchCodec("closeAfterSaves", false),
  createDefaultOnSwitchCodec("changedMark", "none"),
  createDefaultOnSwitchCodec("listEnds", "stop"),
  createDefaultOnSwitchCodec("backAtHome", "stay"),
  createZeroIsOffCodec("closeAfter"),
  createHomeAliasCodec("afterPick"),
  createHomeAliasCodec("afterDigits"),
  createObjectChoiceCodec({
    key: "saved",
    property: "show",
    readWhenUnset: undefined,
    writeWhenUnset: undefined,
  }),
  createObjectChoiceCodec({
    key: "toast",
    property: "look",
    readWhenUnset: "full",
    writeWhenUnset: "bar",
  }),
];

const KIND_CODECS: Readonly<Record<string, readonly Codec[]>> = {
  root: SCREEN_CODECS,
  menu: SCREEN_CODECS,
  header: [FOLD_CODEC],
  action: [ACTION_TYPE_CODEC, createHomeAliasCodec("then")],
  text: [ROLL_CODEC],
  info: [INFO_LOOK_CODEC],
  table: [createDefaultOnSwitchCodec("header", false)],
  script: SCRIPT_CODECS,
  welcome: [createZeroIsOffCodec("seconds")],
  status: [createChoiceSwitchCodec("divider", "line")],
};

export const findCodecs = (kindKey: string): readonly Codec[] => KIND_CODECS[kindKey] ?? [];
