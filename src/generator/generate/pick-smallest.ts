import type { VariantScript } from "./make-variant.ts";
import type { JoinedScript } from "./user-code.ts";

export function pickSmallest(scripts: readonly VariantScript[]): JoinedScript {
  const [first, ...rest] = scripts;
  if (first === undefined) return { text: "", userLines: null };
  return rest.reduce((best, script) => (script.bytes < best.bytes ? script : best), first).script;
}
