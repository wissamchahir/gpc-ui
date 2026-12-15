import type { ReportProblem } from "../reader.ts";

export function checkTextLength(
  text: string,
  where: string,
  maximum: number,
  reportProblem: ReportProblem,
  ending = "",
): void {
  if (text.length > maximum)
    reportProblem(where, `"${text}" is ${text.length} characters; at most ${maximum} fit${ending}`);
}
