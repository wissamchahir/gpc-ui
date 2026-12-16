import { Meter as BaseMeter } from "@base-ui/react/meter";
import { joinClassNames } from "../class-names.ts";
import "./meter.css";

type MeterProperties = {
  label: string;
  text: string;
  value: number;
  maximum: number;
  className?: string;
};

export function Meter({ label, text, value, maximum, className }: MeterProperties) {
  return (
    <BaseMeter.Root
      className={joinClassNames("meter", className)}
      value={value}
      max={maximum}
      aria-label={label}
    >
      <BaseMeter.Label className="meter__label">{text}</BaseMeter.Label>
      <BaseMeter.Track className="meter__track">
        <BaseMeter.Indicator className="meter__indicator" />
      </BaseMeter.Track>
    </BaseMeter.Root>
  );
}
