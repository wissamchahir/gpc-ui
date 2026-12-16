import { USER_CODE_MARKER } from "gpc-ui/generator/generate/user-code.ts";
import { useLayoutEffect, useRef } from "react";
import { createSequence } from "../sequence.ts";
import { tokenize } from "./highlight.ts";
import "./code.css";

const LINES_PER_GROUP = 64;
const EMPTY_LINE = " ";
const LINES_PER_GROUP_PROPERTY = "--lines-per-group";

type Freshness = "current" | "stale";

function Line({ text, number }: { text: string; number: number }) {
  const isMarker = text === USER_CODE_MARKER;
  return (
    <span className={isMarker ? "code__line code__line--marker" : "code__line"}>
      <span className="code__number" aria-hidden="true">
        {number}
      </span>
      {text === ""
        ? EMPTY_LINE
        : tokenize(text).map((token, position) => (
            <span key={position} className={`code__token code__token--${token.kind}`}>
              {token.text}
            </span>
          ))}
      {"\n"}
    </span>
  );
}

function groupLines(script: string): readonly (readonly string[])[] {
  const lines = script.split("\n");
  return createSequence(Math.ceil(lines.length / LINES_PER_GROUP)).map((group) =>
    lines.slice(group * LINES_PER_GROUP, (group + 1) * LINES_PER_GROUP),
  );
}

export function Code({ script, freshness }: { script: string; freshness: Freshness }) {
  const element = useRef<HTMLPreElement>(null);
  useLayoutEffect(() => {
    element.current?.style.setProperty(LINES_PER_GROUP_PROPERTY, `${LINES_PER_GROUP}`);
  }, []);
  return (
    <pre
      ref={element}
      className={`code code--${freshness}`}
      aria-label="Generated script"
      tabIndex={0}
    >
      <code className="code__body">
        {groupLines(script).map((lines, group) => (
          <span key={group} className="code__group">
            {lines.map((text, offset) => {
              const number = group * LINES_PER_GROUP + offset + 1;
              return <Line key={number} text={text} number={number} />;
            })}
          </span>
        ))}
      </code>
    </pre>
  );
}
