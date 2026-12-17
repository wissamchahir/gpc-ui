import type { Kind } from "../../catalog/kinds.ts";

const COMMON_KEY = "when";

export type SharedField = { readonly title: string; readonly keys: readonly string[] };

export const VISIBILITY: SharedField = {
  title: "Visibility",
  keys: ["when", "whenHelp", "only", "onlyHelp"],
};
export const HELP: SharedField = { title: "Help line", keys: ["help"] };
export const ICON: SharedField = { title: "Icon", keys: ["icon"] };

export const SHARED_FIELDS: readonly SharedField[] = [VISIBILITY, HELP, ICON];

export const hasSharedFields = (kind: Kind): boolean => kind.properties.has(COMMON_KEY);
