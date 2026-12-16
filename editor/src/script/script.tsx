import { readOutput, type Build } from "../build/use-build.ts";
import { joinClassNames } from "../design-system/class-names.ts";
import { IconButton } from "../design-system/icon-button/icon-button.tsx";
import { Meter } from "../design-system/meter/meter.tsx";
import { Panel, PanelHead } from "../design-system/panel/panel.tsx";
import { ScrollArea } from "../design-system/scroll-area/scroll-area.tsx";
import { VisuallyHidden } from "../design-system/visually-hidden/visually-hidden.tsx";
import { Code } from "./code.tsx";
import { describeScriptSize } from "./size.ts";
import "./script.css";

const NOTHING_BUILT_BYTES = 0;
const NOTHING_BUILT_SCRIPT = "";

type ScriptProperties = {
  build: Build;
  isCopied: boolean;
  onCopy: () => void;
  className: string;
};

export function Script({ build, isCopied, onCopy, className }: ScriptProperties) {
  const output = readOutput(build);
  const size = describeScriptSize(output?.bytes ?? NOTHING_BUILT_BYTES);
  return (
    <Panel element="section" label="Script" className={joinClassNames("script", className)}>
      <PanelHead title="Script">
        <Meter
          className="script__meter"
          label="Script size"
          text={size.text}
          detail={size.percent}
          tooltip={size.exact}
          tone={size.isDanger ? "danger" : "normal"}
          value={size.bytes}
          maximum={size.maximum}
        />
        <IconButton
          shape="edge"
          side="bottom"
          icon={isCopied ? "check" : "copy"}
          label="Copy script"
          tooltip={isCopied ? "Copied" : "Copy script"}
          disabled={build.kind !== "built"}
          onClick={onCopy}
        />
        <VisuallyHidden element="span" role="status">
          {isCopied ? "Copied the script" : ""}
        </VisuallyHidden>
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
