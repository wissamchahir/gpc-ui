import { computeCost, stripSmallest, stripOnce } from "../../optimizer/index.ts";
import type { ResolvedMenu } from "../resolve/model.ts";
import { buildMenuScript } from "./unoptimized.ts";
import { pinLibraryAgainst } from "./pin-library.ts";
import { PLAIN_VARIANT, type Variant } from "./search-variants.ts";
import { joinUserCode, type JoinedScript, type UserCode } from "./user-code.ts";

export interface PreviewSource {
  readonly menu: ResolvedMenu;
  readonly user: UserCode | null;
}

export interface VariantScript {
  readonly script: JoinedScript;
  readonly bytes: number;
}

function buildVariantSource({ menu, user }: PreviewSource, variant: Variant) {
  const rawScript = buildMenuScript(menu, variant, () => user);
  return user ? pinLibraryAgainst(rawScript, user) : { library: rawScript, pinned: undefined };
}

export function makeQuickVariant(source: PreviewSource): JoinedScript {
  const { library, pinned } = buildVariantSource(source, PLAIN_VARIANT);
  return joinUserCode(stripOnce(library, pinned), source.user);
}

export function makeSearchedVariant(source: PreviewSource, variant: Variant): VariantScript {
  const { library, pinned } = buildVariantSource(source, variant);
  const { user } = source;
  const whole = user ? (text: string) => joinUserCode(text, user).text : undefined;
  const script = joinUserCode(stripSmallest(library, pinned, whole), user);
  return { script, bytes: computeCost(script.text) };
}
