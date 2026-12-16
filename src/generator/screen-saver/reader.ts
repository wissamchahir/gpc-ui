import { LINE_CHARACTERS, MILLISECONDS_PER_SECOND } from "../menu/limits.ts";
import { SCREEN_SAVER_SHOWS } from "./schema.ts";
import type { Menu } from "../menu/model.ts";
import type { ResolvedReader } from "../menu/reader.ts";
import { checkText } from "../menu/measure/text.ts";
import { mention } from "../menu/mention.ts";

const SCREEN_SAVER_KEY = "screenSaver";

export function readScreenSaver(reader: ResolvedReader): Menu["screenSaver"] {
  const { file, reportProblem } = reader;
  const given = file.screenSaver;
  if (given === undefined || given === false) return null;
  const { after, show } = given;
  if (show === "status" && file.status === false)
    reportProblem(
      [SCREEN_SAVER_KEY, "show"],
      `The screen saver shows the status line, and the ${mention("status")} line is off. Turn it on, or pick another thing to show.`,
    );
  const text = given.text ?? file.name.slice(0, LINE_CHARACTERS);
  if (given.text !== undefined && show !== "text")
    reportProblem(
      [SCREEN_SAVER_KEY, "text"],
      `The text only shows when the screen saver shows text. Take it out, or set ${mention("show")} to text.`,
    );
  checkText(text, given.text === undefined ? ["name"] : [SCREEN_SAVER_KEY, "text"], reportProblem);
  return {
    afterMilliseconds: after * MILLISECONDS_PER_SECOND,
    show: SCREEN_SAVER_SHOWS.indexOf(show),
    text,
  };
}
