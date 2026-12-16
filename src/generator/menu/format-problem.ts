import { replaceMentions } from "./mention.ts";
import type { Problem } from "./problem.ts";
import { describePath } from "./schema/describe/path.ts";

const MENU_FILE_WHERE = "menu file";

const quoteKey = (key: string): string => `"${key}"`;

export const formatProblem = ({ path, message }: Problem): string =>
  `${describePath(path) || MENU_FILE_WHERE}: ${replaceMentions(message, quoteKey)}`;
