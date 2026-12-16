import { ZEN_LIMITS } from "gpc-ui/simulator/budget.ts";
import { readOutput, type Build } from "../build/use-build.ts";
import { joinClassNames } from "../design-system/class-names.ts";
import { Meter } from "../design-system/meter/meter.tsx";
import { Panel, PanelHead } from "../design-system/panel/panel.tsx";
import { ScrollArea } from "../design-system/scroll-area/scroll-area.tsx";
import { Code } from "./code.tsx";
import "./script.css";

const BYTES_PER_KILOBYTE = 1024;
const KILOBYTE_DIGITS = 1;
const NOTHING_BUILT_BYTES = 0;
const NOTHING_BUILT_SCRIPT = "";

const formatKilobytes = (bytes: number): string =>
  `${(bytes / BYTES_PER_KILOBYTE).toFixed(KILOBYTE_DIGITS)} KB`;

export function Script({ build, className }: { build: Build; className: string }) {
  const output = readOutput(build);
  const bytes = output?.bytes ?? NOTHING_BUILT_BYTES;
  return (
    <Panel element="section" label="Script" className={joinClassNames("script", className)}>
      <PanelHead title="Script">
        <Meter
          className="script__meter"
          label="Script size"
          text={`${formatKilobytes(bytes)} of ${formatKilobytes(ZEN_LIMITS.bytecode)}`}
          value={bytes}
          maximum={ZEN_LIMITS.bytecode}
        />
      </PanelHead>
      <ScrollArea direction="both" className="panel__fill">
        <Code
          script={output?.script ?? NOTHING_BUILT_SCRIPT}
          freshness={build.kind === "failed" ? "stale" : "current"}
        />
      </ScrollArea>
    </Panel>
  );
}
