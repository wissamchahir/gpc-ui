import { parseSourceOrThrow } from "../../gpc/analyze-source.ts";
import { collectDeclaredNames } from "../../gpc/declared-names.ts";
import { replaceWord } from "./replace-word.ts";
import type { UserCode } from "./user-code.ts";

const RENAME_SUFFIX = "_menu";
const COLLISION_SUFFIX = "_";

function findFreshName(name: string, taken: ReadonlySet<string>): string {
  let fresh = `${name}${RENAME_SUFFIX}`;
  while (taken.has(fresh)) fresh += COLLISION_SUFFIX;
  return fresh;
}

export function pinLibraryAgainst(
  library: string,
  user: UserCode,
): { library: string; pinned: Set<string> } {
  const own = collectDeclaredNames(parseSourceOrThrow(library));
  let renamed = library;
  const taken = new Set([...own, ...user.declared]);
  for (const name of user.declared) {
    if (!own.has(name)) continue;
    const fresh = findFreshName(name, taken);
    taken.add(fresh);
    renamed = replaceWord(renamed, name, fresh);
  }
  const pinned = new Set(
    [...user.named].filter((name) => own.has(name) && !user.declared.has(name)),
  );
  return { library: renamed, pinned };
}
