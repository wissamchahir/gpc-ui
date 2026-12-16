import { buildControlsHeader } from "../controls/read.ts";
import { buildLibraryPartHeader } from "../library/header.ts";
import { buildHeader } from "./header.ts";
import { isController } from "../controls/buttons.ts";
import type { MenuFile } from "./menu-file.ts";
import type { ResolvedMenu } from "../resolve/model.ts";
import { buildInfoReader } from "../info/code.ts";
import { MenuError } from "../menu/error.ts";
import { linkLibrary } from "./link-library.ts";
import { readResolvedMenu } from "../resolve/read.ts";
import type { Variant } from "./search-variants.ts";
import { readUserCode, type UserCode } from "./user-code.ts";

export function generateUnoptimized(
  file: MenuFile,
  shouldUnrollItems = false,
  shouldStoreDefaults = false,
): string {
  return buildMenuScript(readResolvedMenu(file), { shouldUnrollItems, shouldStoreDefaults }, () =>
    readUserCode(file.code),
  );
}

export function buildMenuScript(
  menu: ResolvedMenu,
  { shouldUnrollItems, shouldStoreDefaults }: Variant,
  readCode: () => UserCode | null,
): string {
  const controller = menu.file["controller"];
  if (controller !== undefined && !isController(controller))
    throw new MenuError([
      { path: ["controller"], message: 'Pick "playstation", "xbox" or "auto".' },
    ]);
  const declared = readCode()?.declared;
  const inputs = [...new Set(menu.model.infos.map((info) => info.variable))].filter(
    (name) => !declared?.has(name),
  );
  return (
    inputs.map((name) => `int ${name};\n`).join("") +
    buildHeader(menu, shouldUnrollItems) +
    buildLibraryPartHeader(menu) +
    buildControlsHeader(menu.controls) +
    "\n" +
    linkLibrary(menu, shouldStoreDefaults) +
    buildInfoReader(menu)
  );
}
