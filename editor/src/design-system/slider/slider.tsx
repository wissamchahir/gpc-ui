import { Slider as BaseSlider } from "@base-ui/react/slider";
import { joinClassNames } from "../class-names.ts";
import "./slider.css";

type State = "set" | "unset";

type SliderProperties = {
  label: string;
  value: number;
  minimum: number;
  maximum: number;
  step: number;
  state: State;
  className: string;
  onChange: (value: number) => void;
};

export function Slider({
  label,
  value,
  minimum,
  maximum,
  step,
  state,
  className,
  onChange,
}: SliderProperties) {
  return (
    <BaseSlider.Root
      className={joinClassNames("slider", className)}
      value={value}
      min={minimum}
      max={maximum}
      step={step}
      onValueChange={(next) => {
        if (typeof next === "number") onChange(next);
      }}
    >
      <BaseSlider.Control className="slider__control">
        <BaseSlider.Track className="slider__track">
          <BaseSlider.Indicator className="slider__indicator" />
          <BaseSlider.Thumb
            className={`slider__thumb slider__thumb--${state}`}
            aria-label={label}
          />
        </BaseSlider.Track>
      </BaseSlider.Control>
    </BaseSlider.Root>
  );
}
