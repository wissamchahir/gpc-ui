import type { CheckedScript } from "./check-script.ts";

const MAXIMUM_REMEMBERED_RESULTS = 8;
const rememberedResults = new Map<string, CheckedScript>();

function forgetOldestResult(): void {
  const oldest = rememberedResults.keys().next();
  if (!oldest.done) rememberedResults.delete(oldest.value);
}

export function rememberResult(key: string, make: () => CheckedScript): CheckedScript {
  const found = rememberedResults.get(key);
  if (found !== undefined) {
    rememberedResults.delete(key);
    rememberedResults.set(key, found);
    return found;
  }
  const made = make();
  rememberedResults.set(key, made);
  if (rememberedResults.size > MAXIMUM_REMEMBERED_RESULTS) forgetOldestResult();
  return made;
}
