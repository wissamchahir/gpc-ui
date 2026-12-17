import { describeTooLong, measureOverflow } from "../measure/text.ts";
import type { Path } from "../problem.ts";
import type { ReportProblem } from "../reader.ts";

export function checkTextLength(
  text: string,
  where: Path,
  maximum: number,
  reportProblem: ReportProblem,
  place = "",
): void {
  if (text.length > maximum)
    reportProblem(where, describeTooLong(text, maximum, place), measureOverflow(text, maximum));
}
