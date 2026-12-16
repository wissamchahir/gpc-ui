import { mentionList } from "../mention.ts";
import type { Path } from "../problem.ts";
import type { ReportProblem } from "../reader.ts";

type Layout = "grid" | "paged" | "selector" | "carousel";

export function checkLayout(
  given: Partial<Record<Layout, unknown>>,
  layout: Layout,
  incompatible: readonly Layout[],
  where: Path,
  reportProblem: ReportProblem,
): void {
  if (!incompatible.some((key) => given[key] === true)) return;
  reportProblem(
    [...where, layout],
    `A menu has one layout. Turn this off, or turn off ${mentionList(incompatible)}.`,
  );
}
