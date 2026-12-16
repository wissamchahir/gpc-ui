import { useEffect, useState } from "react";
import type { Insertion } from "../document/insert.ts";
import type { BuildResult } from "./protocol.ts";
import { useBuilder } from "./use-builder.ts";

const PREVIEW_DELAY_MILLISECONDS = 60;

type Preview = { readonly insertion: Insertion; readonly result: BuildResult };

export function usePreview(insertion: Insertion | null): BuildResult | null {
  const builder = useBuilder();
  const [preview, setPreview] = useState<Preview | null>(null);
  useEffect(() => {
    if (insertion === null) return;
    let isCurrent = true;
    const timer = setTimeout(() => {
      void builder.current?.build(insertion.file).then((result) => {
        if (isCurrent) setPreview({ insertion, result });
      });
    }, PREVIEW_DELAY_MILLISECONDS);
    return () => {
      isCurrent = false;
      clearTimeout(timer);
    };
  }, [builder, insertion]);
  return preview !== null && preview.insertion === insertion ? preview.result : null;
}
