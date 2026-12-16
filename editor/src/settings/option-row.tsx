import { useEffect, useRef, type ReactNode } from "react";
import { joinClassNames } from "../design-system/class-names.ts";
import "./option-row.css";

type OptionRowProperties = { isFocused: boolean; position: "first" | "rest"; children: ReactNode };

export function OptionRow({ isFocused, position, children }: OptionRowProperties) {
  const row = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (isFocused) row.current?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [isFocused]);
  return (
    <div
      ref={row}
      className={joinClassNames(
        "option-row",
        isFocused ? "option-row--focused" : undefined,
        position === "rest" ? "option-row--rest" : undefined,
      )}
    >
      {children}
    </div>
  );
}
