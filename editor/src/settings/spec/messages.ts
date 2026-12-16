const PLURAL_RULES = new Intl.PluralRules("en");
const lineWord = (count: number): string =>
  PLURAL_RULES.select(count) === "one" ? "line" : "lines";

export const MESSAGES = {
  rangeOrder: (from: number) => `Must be more than ${from}.`,
  lineCount: (count: number, limit: number) => `${count} of ${limit} lines`,
  tooManyLines: (extra: number) => `Cut ${extra} ${lineWord(extra)} to fit the screen.`,
  missingSetting: "This setting was deleted. Choose another.",
  missingScreen: "This screen was deleted. Choose another.",
  characterCount: (count: number, limit: number) => `${count} of ${limit}`,
} as const;
