import { checkTextLength } from "../menu/validation/text-length.ts";
import { countCharactersThatFit, countWelcomeLines } from "../menu/measure/geometry.ts";
import { LINE_CHARACTERS } from "../menu/limits.ts";
import { convertSecondsToMilliseconds } from "../menu/milliseconds.ts";
import type { Menu, TextSize } from "../menu/model.ts";
import type { ResolvedReader } from "../menu/reader.ts";
import { claimId, createSetting } from "../menu/reader.ts";
import { checkText, checkTextFits } from "../menu/measure/text.ts";
import { mention } from "../menu/mention.ts";

const WELCOME_KEY = "welcome";
const WELCOME_SEEN_ID = "welcome_seen";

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
  const titlePath = [WELCOME_KEY, "title"];
  checkText(title, titlePath, reportProblem);
  const titleFits = countCharactersThatFit(titleFont);
  checkTextLength(title, titlePath, titleFits, reportProblem, formatFontSuffix(titleFont));
  if (maximumLines === 0)
    reportProblem(
      [WELCOME_KEY, "titleFont"],
      `A ${titleFont} title with ${lineFont} lines leaves no room for lines. Use a smaller ${mention("titleFont")} or ${mention("font")}.`,
    );
  else if (lines.length === 0 || lines.length > maximumLines)
    reportProblem(
      [WELCOME_KEY, "lines"],
      `Only ${maximumLines} fit between the title and the footer. Use ${maximumLines === 1 ? "1 line" : `1 to ${maximumLines} lines`}.${titleFont === "small" ? "" : ` A smaller ${mention("titleFont")} leaves more room.`}`,
    );
  lines.forEach((line, position) => {
    const linePath = [WELCOME_KEY, "lines", position];
    checkText(line, linePath, reportProblem);
    checkTextLength(line, linePath, lineCharacters, reportProblem, formatFontSuffix(lineFont));
  });
  const footer = given.footer === undefined ? null : say(given.footer);
  if (footer !== null)
    checkTextFits(footer, [WELCOME_KEY, "footer"], LINE_CHARACTERS, reportProblem);
  let once = -1;
  if (given.once === true) {
    claimId(reader, WELCOME_SEEN_ID, [WELCOME_KEY, "once"]);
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
