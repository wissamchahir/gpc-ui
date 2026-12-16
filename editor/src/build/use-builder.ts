import { useEffect, useRef, type RefObject } from "react";
import { createBuilder, type Builder } from "./builder.ts";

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
