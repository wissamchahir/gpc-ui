import { ZEN_LIMITS } from "gpc-ui/simulator/budget.ts";
import type { Build } from "../build/use-build.ts";
import { joinClassNames } from "../design-system/class-names.ts";
import { Meter } from "../design-system/meter/meter.tsx";
import { Panel, PanelHead } from "../design-system/panel/panel.tsx";
import { ScrollArea } from "../design-system/scroll-area/scroll-area.tsx";
import { Code } from "./code.tsx";
import "./script.css";

const BYTES_PER_KILOBYTE = 1024;
const KILOBYTE_DIGITS = 1;

const formatKilobytes = (bytes: number): string =>
  `${(bytes / BYTES_PER_KILOBYTE).toFixed(KILOBYTE_DIGITS)} KB`;

export function Script({ build, className }: { build: Build; className: string }) {
  return (
    <Panel element="section" label="Script" className={joinClassNames("script", className)}>
      <PanelHead title="Script">
        <Meter
          className="script__meter"
          label="Script size"
          text={`${formatKilobytes(build.bytes)} of ${formatKilobytes(ZEN_LIMITS.bytecode)}`}
          value={build.bytes}
          maximum={ZEN_LIMITS.bytecode}
        />
      </PanelHead>
      <ScrollArea direction="both" className="panel__fill">
        <Code script={build.script} freshness={build.kind === "failed" ? "stale" : "current"} />
      </ScrollArea>
    </Panel>
  );
}
