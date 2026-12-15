import { encodeCondition, setSpaceRowConditions } from "../row/condition.ts";
import type { ResolvedReader } from "../reader.ts";

export const ONLY_KINDS: Readonly<
  Record<string, { readonly pios: readonly string[]; readonly words: string }>
> = {
  ps5: { pios: ["PIO_PS5"], words: "a PS5 controller" },
  playstation: { pios: ["PIO_PS4", "PIO_PS5"], words: "a PlayStation controller" },
  xbox: { pios: ["PIO_XB1", "PIO_XB360"], words: "an Xbox controller" },
};

export interface Device {
  readonly only: string[];
  readonly hasSlot: boolean;
}

export const SLOT_VARIABLE = "zen_slot";

export function readDevice(reader: ResolvedReader, onlyKinds: string[]): Device {
  const {
    profiles,
    content: { settings, infos },
    references: { onlys },
  } = reader;
  const profileCount = profiles === null ? 0 : 1;
  const firstOnly = settings.length + infos.length + profileCount;
  for (const { row, kind, follows } of onlys) {
    row.when = encodeCondition(firstOnly + onlyKinds.indexOf(kind));
    setSpaceRowConditions(follows, row.when);
  }
  return {
    only: onlyKinds,
    hasSlot: infos.some((info) => info.variable === SLOT_VARIABLE),
  };
}
