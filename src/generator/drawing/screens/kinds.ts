import { SCREEN_KINDS } from "../../screens/kinds.ts";
import type { MenuModel } from "../state.ts";

export function checkScreenKinds(model: MenuModel, problems: string[]) {
  for (const screen of model.screens) {
    if (!SCREEN_KINDS.includes(screen.kind) && screen.kind !== "panel")
      problems.push(`${screen.title}: a ${screen.kind} screen is not drawn by the new library yet`);
  }
  if (problems.length) throw new Error(problems.join("\n"));
}
