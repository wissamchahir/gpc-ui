import { useEffect, useRef, useState, type RefObject } from "react";
import type { MenuFile } from "../document/menu-file.ts";
import { createBuilder, type Builder } from "./builder.ts";

const BUILD_DELAY_MILLISECONDS = 120;

export type Build =
  | { readonly kind: "building"; readonly script: string; readonly bytes: number }
  | { readonly kind: "built"; readonly script: string; readonly bytes: number }
  | {
      readonly kind: "failed";
      readonly script: string;
      readonly bytes: number;
      readonly problems: readonly string[];
    };

const FIRST_BUILD: Build = { kind: "building", script: "", bytes: 0 };

const markBuilding = (previous: Build): Build =>
  previous.kind === "failed"
    ? previous
    : { kind: "building", script: previous.script, bytes: previous.bytes };

export function useBuilder(): RefObject<Builder | null> {
  const builder = useRef<Builder | null>(null);
  useEffect(() => {
    const created = createBuilder();
    builder.current = created;
    return () => {
      created.stop();
      builder.current = null;
    };
  }, []);
  return builder;
}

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
            ? { kind: "built", script: result.script, bytes: result.bytes }
            : {
                kind: "failed",
                script: previous.script,
                bytes: previous.bytes,
                problems: result.problems,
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
