import { ACTIONS, USER_ACTION_NUMBER, FIRST_CUSTOM_ACTION_INDEX } from "../generate/actions.ts";
import type { ResolvedMenu } from "../resolve/model.ts";
import { encodeFlag } from "../declarations/encode-flag.ts";

export const buildActionDefineLines = ({ actions, items }: ResolvedMenu): string[] => [
  ...actions.map((name, index) => `define ${name} = ${index + FIRST_CUSTOM_ACTION_INDEX};`),
  `define HAS_USER_CODE = ${encodeFlag(items.some((item) => item.action === USER_ACTION_NUMBER))};`,
  ...ACTIONS.map((action, index) => `define ACTION_${action} = ${index};`),
];
