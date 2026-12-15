import type { ResolvedMenu } from "../resolve/model.ts";
import { findActionNumber } from "../generate/actions.ts";
import { KIND_NUMBER } from "../items/kinds.ts";
import { hasSaveToast } from "../toast/capacity.ts";

const RESET_ACTION = findActionNumber("RESET");

const RESET_TEXT = "Reset to defaults";

export const MESSAGE_NAMES = ["reset", "saved"] as const;

type MessageName = (typeof MESSAGE_NAMES)[number];

interface MessageDefinition {
  readonly isListed: (menu: ResolvedMenu) => boolean;
  readonly buildText: (menu: ResolvedMenu) => string;
}

const MESSAGES: Readonly<Record<MessageName, MessageDefinition>> = {
  reset: {
    isListed: (menu) =>
      menu.items.some((item) => item.kind === KIND_NUMBER.BUTTON && item.action === RESET_ACTION),
    buildText: () => RESET_TEXT,
  },
  saved: {
    isListed: hasSaveToast,
    buildText: (menu) => menu.model.saved.text,
  },
};

export const listMessages = (menu: ResolvedMenu) =>
  MESSAGE_NAMES.filter((name) => MESSAGES[name].isListed(menu));

export const buildMessageText = (menu: ResolvedMenu, name: MessageName) =>
  MESSAGES[name].buildText(menu);
