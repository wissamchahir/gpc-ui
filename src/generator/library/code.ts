import type { ResolvedMenu } from "../resolve/model.ts";
import type { LibraryPart } from "./part.ts";
import { LIBRARY_PARTS } from "./catalog.ts";
import { readLibraryFile } from "./files.ts";
import { buildPlaceholders } from "./placeholder.ts";

function buildScreenDispatch(menu: ResolvedMenu, hook: "draw" | "handle"): string {
  const screenModules = LIBRARY_PARTS.filter(
    (part): part is LibraryPart & { readonly screenKind: string } =>
      Boolean(part.screenKind) && part.isUsed(menu),
  );
  const branches = screenModules.map(
    (part) =>
      `if (SCREENS_KIND[screen] == SCREEN_${part.screenKind.toUpperCase()}) ${hook}_${part.name.replaceAll("-", "_")}_screen();`,
  );
  return `function ${hook}_screen() { ${branches.join(" else ")} }\n`;
}

export function buildLibraryPartCode(menu: ResolvedMenu): string {
  return [
    ...LIBRARY_PARTS.map((part) =>
      part.isUsed(menu)
        ? readLibraryFile(part.file)
        : buildPlaceholders(part.file, part.placeholders),
    ),
    buildScreenDispatch(menu, "draw"),
    buildScreenDispatch(menu, "handle"),
  ].join("\n");
}
