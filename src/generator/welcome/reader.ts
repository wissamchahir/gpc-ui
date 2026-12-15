import { checkTextLength } from "../menu/validation/text-length.ts";
import { countCharactersThatFit, countWelcomeLines } from "../menu/measure/geometry.ts";
import { LINE_CHARACTERS, WELCOME_LINES } from "../menu/limits.ts";
import { convertSecondsToMilliseconds } from "../menu/milliseconds.ts";
import type { Menu, TextSize } from "../menu/model.ts";
import type { ResolvedReader } from "../menu/reader.ts";
import { claimId, createSetting } from "../menu/reader.ts";
import { checkText, checkTextFits } from "../menu/measure/text.ts";
import { WELCOME_LINES_MESSAGE } from "./schema.ts";

const WELCOME_SEEN_ID = "welcome_seen";

const MAXIMUM_SMALL_WELCOME_LINES = WELCOME_LINES.small;

const DEFAULT_WELCOME_TITLE = "WELCOME";

const WELCOME_SEEN_LABEL = "Welcome";

function formatFontSuffix(font: TextSize): string {
  return font === "small" ? "" : ` in the ${font} font`;
}

export function readWelcome(reader: ResolvedReader): Menu["welcome"] {
  const {
    file,
    reportProblem,
    say,
    content: { settings },
  } = reader;
  const given = file.welcome;
  if (given === undefined) return null;
  const title = say(given.title ?? DEFAULT_WELCOME_TITLE);
  const lines = given.lines.map((line) => say(line));
  const { font: lineFont, titleFont } = given;
  const maximumLines = countWelcomeLines(titleFont, lineFont);
  const lineCharacters = countCharactersThatFit(lineFont);
  checkText(title, "welcome title", reportProblem);
  const titleFits = countCharactersThatFit(titleFont);
  checkTextLength(title, "welcome title", titleFits, reportProblem, formatFontSuffix(titleFont));
  if (maximumLines === 0)
    reportProblem(
      "welcome",
      `a ${titleFont} title and ${lineFont} lines leave no room between the title and the footer; give "titleFont": "small" or a smaller "font"`,
    );
  else if (lines.length === 0 || lines.length > maximumLines)
    reportProblem(
      "welcome lines",
      titleFont === "small" && maximumLines === MAXIMUM_SMALL_WELCOME_LINES
        ? WELCOME_LINES_MESSAGE
        : `give 1 to ${maximumLines} line${maximumLines === 1 ? "" : "s"}: ${maximumLines} fit${maximumLines === 1 ? "s" : ""} between the title and the footer in the ${lineFont} font${titleFont === "small" ? "" : ` under a ${titleFont} title (a "titleFont" of "small" leaves more room)`}`,
    );
  lines.forEach((line, position) => {
    checkText(line, `welcome line ${position + 1}`, reportProblem);
    checkTextLength(
      line,
      `welcome line ${position + 1}`,
      lineCharacters,
      reportProblem,
      formatFontSuffix(lineFont),
    );
  });
  const footer = given.footer === undefined ? null : say(given.footer);
  if (footer !== null) checkTextFits(footer, "welcome footer", LINE_CHARACTERS, reportProblem);
  let once = -1;
  if (given.once === true) {
    claimId(reader, WELCOME_SEEN_ID, "welcome", "name");
    settings.push(
      createSetting(reader, {
        id: WELCOME_SEEN_ID,
        name: WELCOME_SEEN_ID.toUpperCase(),
        label: WELCOME_SEEN_LABEL,
        style: "switch",
        minimum: 0,
        maximum: 1,
        initial: 0,
        isHidden: true,
      }),
    );
    once = settings.length - 1;
  }
  return {
    title,
    lines,
    footer,
    look: given.look,
    font: lineFont,
    titleFont,
    once,
    milliseconds: convertSecondsToMilliseconds(given.seconds),
  };
}
