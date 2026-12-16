import { IDENTIFIER_KEY, createNamedIdentifier } from "../../../document/identifiers.ts";
import type { Codec } from "../codec.ts";

const TYPE_KEY = "do";
const NAME_KEY = "action";
const FALLBACK_IDENTIFIER = "action";
const BUILT_IN_TYPES: readonly unknown[] = ["reset", "close"];

export const ACTION_TYPE_CODEC: Codec = {
  specKeys: [TYPE_KEY],
  fileKeys: [TYPE_KEY, IDENTIFIER_KEY],
  read: (node) => (node[TYPE_KEY] === undefined ? {} : { [TYPE_KEY]: node[TYPE_KEY] }),
  write: ({ node, changes, takenIdentifiers }) => {
    const type = changes[TYPE_KEY];
    if (BUILT_IN_TYPES.includes(type))
      return { [TYPE_KEY]: String(type), [IDENTIFIER_KEY]: undefined };
    const existing = node[IDENTIFIER_KEY];
    const name = node[NAME_KEY];
    return {
      [TYPE_KEY]: undefined,
      [IDENTIFIER_KEY]:
        typeof existing === "string"
          ? existing
          : createNamedIdentifier(
              typeof name === "string" ? name : null,
              FALLBACK_IDENTIFIER,
              takenIdentifiers,
            ),
    };
  },
};
