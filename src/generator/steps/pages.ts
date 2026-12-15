import type { ScreenModel } from "../resolve/model.ts";

interface StepSource {
  title?: unknown;
  body?: unknown;
}

export const readSteps = (screen: ScreenModel) =>
  screen.kind === "steps" && Array.isArray(screen.source?.["pages"])
    ? (screen.source["pages"] as StepSource[])
    : [];
