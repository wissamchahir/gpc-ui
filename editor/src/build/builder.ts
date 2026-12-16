import type { MenuFile } from "../document/menu-file.ts";
import { readBuildResponse, type BuildRequest, type BuildResult } from "./protocol.ts";

export type Builder = {
  readonly build: (file: MenuFile) => Promise<BuildResult>;
  readonly stop: () => void;
};

export function createBuilder(): Builder {
  const worker = new Worker(new URL("./generate-worker.ts", import.meta.url), { type: "module" });
  const waiting = new Map<number, (result: BuildResult) => void>();
  let nextIdentifier = 0;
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
    stop: () => worker.terminate(),
  };
}
