import type { CheckedScript } from "gpc-ui/generator/generate/check-script.ts";
import { useEffect, useState } from "react";
import type { MenuFile } from "../document/menu-file.ts";
import { locateProblem, type Problem } from "./problem.ts";
import { useBuilder } from "./use-builder.ts";

const BUILD_DELAY_MILLISECONDS = 120;

export type Build =
  | { readonly kind: "building"; readonly latest: CheckedScript | null }
  | { readonly kind: "built"; readonly output: CheckedScript }
  | {
      readonly kind: "failed";
      readonly latest: CheckedScript | null;
      readonly problems: readonly Problem[];
    };

const FIRST_BUILD: Build = { kind: "building", latest: null };

export const readOutput = (build: Build): CheckedScript | null =>
  build.kind === "built" ? build.output : build.latest;

const markBuilding = (previous: Build): Build =>
  previous.kind === "failed" ? previous : { kind: "building", latest: readOutput(previous) };

export function useBuild(file: MenuFile): Build {
  const builder = useBuilder();
  const [build, setBuild] = useState<Build>(FIRST_BUILD);
  useEffect(() => {
    let isCurrent = true;
    const timer = setTimeout(() => {
      setBuild(markBuilding);
      void builder.current?.build(file).then((result) => {
        if (!isCurrent) return;
        setBuild((previous) =>
          result.kind === "built"
            ? result
            : {
                kind: "failed",
                latest: readOutput(previous),
                problems: result.problems.map((problem) => locateProblem(file, problem)),
              },
        );
      });
    }, BUILD_DELAY_MILLISECONDS);
    return () => {
      isCurrent = false;
      clearTimeout(timer);
    };
  }, [builder, file]);
  return build;
}
