import { convertSecondsToMilliseconds } from "../milliseconds.ts";
import { mention } from "../mention.ts";
import type { ResolvedReader } from "../reader.ts";

export function readClosing(reader: ResolvedReader): {
  closeMilliseconds: number;
  shouldCloseAfterSaves: boolean;
} {
  const { file, reportProblem } = reader;
  const closeMilliseconds = convertSecondsToMilliseconds(file.closeAfter);
  if (file.closeAfterSaves !== undefined && closeMilliseconds === 0)
    reportProblem(
      ["closeAfterSaves"],
      `The menu never closes by itself. Set ${mention("closeAfter")}, or take this out.`,
    );
  return { closeMilliseconds, shouldCloseAfterSaves: file.closeAfterSaves ?? true };
}
