import { formatQuotedList } from "../../words/quoted-list.ts";
import type { ReportProblem } from "../reader.ts";

type Layout = "grid" | "paged" | "selector" | "carousel";

export function checkLayout(
  given: Partial<Record<Layout, unknown>>,
  layout: Layout,
  incompatible: readonly Layout[],
  where: string,
  reportProblem: ReportProblem,
): void {
  if (!incompatible.some((key) => given[key] === true)) return;
  const names = formatQuotedList([...incompatible, layout]);
  reportProblem(
    where,
    incompatible.length === 1
      ? `a menu is either ${names}, not both`
      : `a menu is one of ${names}, not more than one`,
  );
}
