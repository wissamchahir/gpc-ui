import { Meter as BaseMeter } from "@base-ui/react/meter";
import { joinClassNames } from "../class-names.ts";
import { Tooltip } from "../tooltip/tooltip.tsx";
import "./meter.css";

type Tone = "normal" | "danger";

type MeterProperties = {
  label: string;
  text: string;
  detail: string;
  tooltip: string;
  tone: Tone;
  value: number;
  maximum: number;
  className?: string;
};

export function Meter({
  label,
  text,
  detail,
  tooltip,
  tone,
  value,
  maximum,
  className,
}: MeterProperties) {
  return (
    <Tooltip label={tooltip} side="bottom">
      <BaseMeter.Root
        className={joinClassNames("meter", `meter--${tone}`, className)}
        value={value}
        max={maximum}
        aria-label={label}
        tabIndex={0}
      >
        <BaseMeter.Label className="meter__label">
          {text} <span className="meter__detail">{detail}</span>
        </BaseMeter.Label>
        <BaseMeter.Track className="meter__track">
          <BaseMeter.Indicator className="meter__indicator" />
        </BaseMeter.Track>
      </BaseMeter.Root>
    </Tooltip>
  );
}
