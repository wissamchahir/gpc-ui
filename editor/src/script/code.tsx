import { USER_CODE_MARKER } from "gpc-ui/generator/generate/user-code.ts";
import { useEffect, useLayoutEffect, useRef } from "react";
import type { FocusRequest } from "../app/focus-request.ts";
import { joinClassNames } from "../design-system/class-names.ts";
import { createSequence } from "../sequence.ts";
import { tokenize } from "./highlight.ts";
import "./code.css";

const LINES_PER_GROUP = 64;
const EMPTY_LINE = " ";
const LINES_PER_GROUP_PROPERTY = "--lines-per-group";

type Freshness = "current" | "stale";

type LineProperties = { text: string; number: number; isFocused: boolean };

function Line({ text, number, isFocused }: LineProperties) {
  return (
    <span
      className={joinClassNames(
        "code__line",
        text === USER_CODE_MARKER ? "code__line--marker" : undefined,
        isFocused ? "code__line--focused" : undefined,
      )}
      data-number={number}
    >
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

type CodeProperties = {
  script: string;
  freshness: Freshness;
  focusedLine: FocusRequest<number | null> | null;
};

function findCodeLineNumber(script: string, line: number | null): number | null {
  const markerIndex = script.split("\n").indexOf(USER_CODE_MARKER);
  if (markerIndex === -1) return null;
  return markerIndex + 1 + (line ?? 0);
}

export function Code({ script, freshness, focusedLine }: CodeProperties) {
  const element = useRef<HTMLPreElement>(null);
  const focusedNumber =
    focusedLine === null ? null : findCodeLineNumber(script, focusedLine.target);
  const focusTimestamp = focusedLine?.timestamp ?? null;
  useLayoutEffect(() => {
    element.current?.style.setProperty(LINES_PER_GROUP_PROPERTY, `${LINES_PER_GROUP}`);
  }, []);
  useEffect(() => {
    if (focusTimestamp === null || focusedNumber === null) return;
    element.current
      ?.querySelector(`[data-number="${focusedNumber}"]`)
      ?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [focusTimestamp, focusedNumber]);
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
              return (
                <Line
                  key={number}
                  text={text}
                  number={number}
                  isFocused={focusedLine?.isFlashing === true && number === focusedNumber}
                />
              );
            })}
          </span>
        ))}
      </code>
    </pre>
  );
}
