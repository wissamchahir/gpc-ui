import { useEffect, useRef, type ReactNode } from "react";
import "./field-flash.css";

export function FieldFlash({ isFocused, children }: { isFocused: boolean; children: ReactNode }) {
  const element = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (isFocused) element.current?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [isFocused]);
  return (
    <div ref={element} className={isFocused ? "field-flash field-flash--focused" : "field-flash"}>
      {children}
    </div>
  );
}
