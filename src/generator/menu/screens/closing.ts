import { convertSecondsToMilliseconds } from "../milliseconds.ts";
import type { ResolvedReader } from "../reader.ts";

export function readClosing(reader: ResolvedReader): {
  closeMilliseconds: number;
  shouldCloseAfterSaves: boolean;
} {
  const { file, reportProblem } = reader;
  const closeMilliseconds = convertSecondsToMilliseconds(file.closeAfter);
  if (file.closeAfterSaves !== undefined && closeMilliseconds === 0)
    reportProblem(
      "closeAfterSaves",
      'goes with "closeAfter", and this menu never closes by itself',
    );
  return { closeMilliseconds, shouldCloseAfterSaves: file.closeAfterSaves ?? true };
}
