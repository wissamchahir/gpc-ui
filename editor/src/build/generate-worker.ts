import type { MenuFile as GeneratorMenuFile } from "gpc-ui/generator/generate/menu-file.ts";
import { generatePreview } from "gpc-ui/generator/generate/preview.ts";
import { MenuError } from "gpc-ui/generator/menu/error.ts";
import { estimateBudget } from "gpc-ui/simulator/budget.ts";
import { isJsonList } from "../document/json.ts";
import type { MenuFile } from "../document/menu-file.ts";
import { loadLibrary } from "./library.ts";
import { readBuildRequest, type BuildResponse, type BuildResult } from "./protocol.ts";

const SUMMARY_LINE = "The menu has";
const MISSING_MENU = "The menu needs a title and a list of items.";
const UNMEASURABLE_SCRIPT = "The script size couldn't be measured.";

loadLibrary();

const isGeneratorMenuFile = (file: MenuFile): file is MenuFile & GeneratorMenuFile =>
  typeof file.menu["title"] === "string" && isJsonList(file.menu["items"]);

function readProblems(error: unknown): readonly string[] {
  if (error instanceof MenuError) return error.problems;
  const message = error instanceof Error ? error.message : String(error);
  return message.split("\n").filter((line) => line.trim() !== "" && !line.startsWith(SUMMARY_LINE));
}

function build(file: MenuFile): BuildResult {
  if (!isGeneratorMenuFile(file)) return { kind: "failed", problems: [MISSING_MENU] };
  try {
    const script = generatePreview(file);
    const budget = estimateBudget(script);
    if (budget === null) return { kind: "failed", problems: [UNMEASURABLE_SCRIPT] };
    return { kind: "built", script, bytes: budget.bytecode };
  } catch (error) {
    return { kind: "failed", problems: readProblems(error) };
  }
}

addEventListener("message", (event: MessageEvent<unknown>) => {
  const request = readBuildRequest(event.data);
  if (request === null) return;
  const response: BuildResponse = { identifier: request.identifier, result: build(request.file) };
  postMessage(response);
});
