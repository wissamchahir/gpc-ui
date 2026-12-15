import { LINE_CHARACTERS, MILLISECONDS_PER_SECOND } from "../menu/limits.ts";
import { SCREEN_SAVER_SHOWS } from "./schema.ts";
import type { Menu } from "../menu/model.ts";
import type { ResolvedReader } from "../menu/reader.ts";
import { checkText } from "../menu/measure/text.ts";

export function readScreenSaver(reader: ResolvedReader): Menu["screenSaver"] {
  const { file, reportProblem } = reader;
  const given = file.screenSaver;
  if (given === undefined || given === false) return null;
  const { after, show } = given;
  if (show === "status" && file.status === false)
    reportProblem("screenSaver", '"show": "status" needs the status line, so leave "status" on');
  const text = given.text ?? file.name.slice(0, LINE_CHARACTERS);
  if (given.text !== undefined && show !== "text")
    reportProblem("screenSaver", '"text" is only for "show": "text"');
  checkText(text, "screenSaver text", reportProblem);
  return {
    afterMilliseconds: after * MILLISECONDS_PER_SECOND,
    show: SCREEN_SAVER_SHOWS.indexOf(show),
    text,
  };
}
