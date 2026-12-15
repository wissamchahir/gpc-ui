import type { ResolvedMenu } from "../resolve/model.ts";
import type { ScreenKind } from "../screens/kinds.ts";
import type { Placeholder } from "./placeholder.ts";

export interface LibraryPart {
  readonly name: string;
  readonly file: string;
  readonly screenKind?: ScreenKind;
  readonly isUsed: (menu: ResolvedMenu) => boolean;
  readonly buildHeader: (menu: ResolvedMenu) => readonly string[];
  readonly placeholders: readonly Placeholder[];
}
