import { useEffect, useState } from "react";
import type { Preview } from "../palette/preview.ts";
import { useBuilder } from "./use-builder.ts";

const PREVIEW_DELAY_MILLISECONDS = 60;

export type BuiltPreview = { readonly preview: Preview; readonly script: string };

export function usePreview(preview: Preview | null): BuiltPreview | null {
  const builder = useBuilder();
  const [built, setBuilt] = useState<BuiltPreview | null>(null);
  if (preview === null && built !== null) setBuilt(null);
  useEffect(() => {
    if (preview === null) return;
    let isCurrent = true;
    const timer = setTimeout(() => {
      void builder.current?.build(preview.file).then((result) => {
        if (isCurrent && result.kind === "built")
          setBuilt({ preview, script: result.output.script });
      });
    }, PREVIEW_DELAY_MILLISECONDS);
    return () => {
      isCurrent = false;
      clearTimeout(timer);
    };
  }, [builder, preview]);
  return preview === null ? null : built;
}
