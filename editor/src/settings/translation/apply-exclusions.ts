import type { JsonObject } from "../../document/json.ts";
import { applyOptionChanges, type OptionChanges } from "../../document/set-options.ts";
import type { Exclusion } from "./exclusion.ts";
import { EXCLUSIONS } from "./exclusions.ts";
import type { Occupant } from "./occupant.ts";

const isOccupying = (occupants: readonly Occupant[], node: JsonObject): boolean =>
  occupants.some((occupant) => occupant.isOccupied(node[occupant.key]));

const isTouching = (occupants: readonly Occupant[], changes: OptionChanges): boolean =>
  occupants.some(
    (occupant) =>
      Object.hasOwn(changes, occupant.key) && occupant.isOccupied(changes[occupant.key]),
  );

const clear = (occupants: readonly Occupant[], node: JsonObject): OptionChanges =>
  Object.fromEntries(
    occupants
      .filter((occupant) => occupant.isOccupied(node[occupant.key]))
      .map((occupant) => [occupant.key, undefined]),
  );

function resolve(exclusion: Exclusion, node: JsonObject, changes: OptionChanges): OptionChanges {
  const { first, second } = exclusion;
  const merged = applyOptionChanges(node, changes);
  if (!isOccupying(first, merged) || !isOccupying(second, merged)) return {};
  const isFirstTouched = isTouching(first, changes);
  const isSecondTouched = isTouching(second, changes);
  if (exclusion.isFirstProtected && (isFirstTouched || isSecondTouched))
    return clear(second, merged);
  if (isSecondTouched && !isFirstTouched) return clear(first, merged);
  return isFirstTouched ? clear(second, merged) : {};
}

export function applyExclusions(
  kindKey: string,
  node: JsonObject,
  changes: OptionChanges,
): OptionChanges {
  return EXCLUSIONS.filter((exclusion) => exclusion.kindKey === kindKey).reduce(
    (current, exclusion) => ({ ...current, ...resolve(exclusion, node, current) }),
    changes,
  );
}
