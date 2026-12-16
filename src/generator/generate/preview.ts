import { checkScript } from "./check-script.ts";
import { LookError } from "./look-error.ts";
import { StrippingError } from "./stripping-error.ts";
import type { MenuFile } from "./menu-file.ts";
import { makeQuickVariant, makeSearchedVariant, type PreviewSource } from "./make-variant.ts";
import { pickSmallest } from "./pick-smallest.ts";
import { readResolvedMenu } from "../resolve/read.ts";
import { rememberResult } from "./remember-result.ts";
import { searchVariants } from "./search-variants.ts";
import { readUserCode } from "./user-code.ts";

function buildSearchedPreview(source: PreviewSource): string {
  const scripts = searchVariants(source.menu.items.length).map((variant) =>
    makeSearchedVariant(source, variant),
  );
  return checkScript(source.menu, pickSmallest(scripts));
}

const isLookFailure = (error: unknown) =>
  error instanceof LookError || error instanceof StrippingError;

export function generatePreview(file: MenuFile): string {
  return rememberResult(`preview ${JSON.stringify(file)}`, () => {
    const user = readUserCode(file.code);
    const menu = readResolvedMenu(file);
    const source = { menu, user };
    try {
      return checkScript(menu, makeQuickVariant(source));
    } catch (error) {
      if (isLookFailure(error)) return buildSearchedPreview(source);
      throw error;
    }
  });
}
