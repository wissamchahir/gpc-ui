import type { MenuFile } from "../document/menu-file.ts";
import { readBuildResponse, type BuildRequest, type BuildResult } from "./protocol.ts";

export type Builder = {
  readonly build: (file: MenuFile) => Promise<BuildResult>;
  readonly stop: () => void;
};

const CRASHED_PROBLEM = "The build stopped unexpectedly. Reload the page to try again.";
const STOPPED_PROBLEM = "The build was stopped.";

export function createBuilder(): Builder {
  const worker = new Worker(new URL("./generate-worker.ts", import.meta.url), { type: "module" });
  const waiting = new Map<number, (result: BuildResult) => void>();
  let nextIdentifier = 0;
  const failWaiting = (problem: string) => {
    for (const resolve of waiting.values()) resolve({ kind: "failed", problems: [problem] });
    waiting.clear();
  };
  worker.addEventListener("error", () => failWaiting(CRASHED_PROBLEM));
  worker.addEventListener("message", (event: MessageEvent<unknown>) => {
    const response = readBuildResponse(event.data);
    if (response === null) return;
    waiting.get(response.identifier)?.(response.result);
    waiting.delete(response.identifier);
  });
  return {
    build: (file) =>
      new Promise((resolve) => {
        nextIdentifier += 1;
        const request: BuildRequest = { identifier: nextIdentifier, file };
        waiting.set(request.identifier, resolve);
        worker.postMessage(request);
      }),
    stop: () => {
      worker.terminate();
      failWaiting(STOPPED_PROBLEM);
    },
  };
}
