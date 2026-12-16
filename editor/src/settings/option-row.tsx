import { useEffect, useRef, type ReactNode } from "react";
import "./option-row.css";

export function OptionRow({ isFocused, children }: { isFocused: boolean; children: ReactNode }) {
  const row = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (isFocused) row.current?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [isFocused]);
  return (
    <div ref={row} className={isFocused ? "option-row option-row--focused" : "option-row"}>
      {children}
    </div>
  );
}
