import type { MenuFile as GeneratorMenuFile } from "gpc-ui/generator/generate/menu-file.ts";
import { generatePreview } from "gpc-ui/generator/generate/preview.ts";
import { MenuError } from "gpc-ui/generator/menu/error.ts";
import type { Problem } from "gpc-ui/generator/menu/problem.ts";
import { estimateBudget } from "gpc-ui/simulator/budget.ts";
import { isJsonList } from "../document/json.ts";
import type { MenuFile } from "../document/menu-file.ts";
import { loadLibrary } from "./library.ts";
import { readBuildRequest, type BuildResponse, type BuildResult } from "./protocol.ts";

const MISSING_MENU: Problem = {
  path: ["menu"],
  message: "The menu has no title or items. Add a title and at least one item.",
};
const UNMEASURABLE_SCRIPT: Problem = {
  path: [],
  message: "The script's size couldn't be measured. Undo the last change and try again.",
};
const describeFailure = (message: string): Problem => ({
  path: [],
  message: `The script couldn't be built: ${message}`,
});

loadLibrary();

const isGeneratorMenuFile = (file: MenuFile): file is MenuFile & GeneratorMenuFile =>
  typeof file.menu["title"] === "string" && isJsonList(file.menu["items"]);

function readProblems(error: unknown): readonly Problem[] {
  if (error instanceof MenuError) return error.problems;
  return [describeFailure(error instanceof Error ? error.message : String(error))];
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
