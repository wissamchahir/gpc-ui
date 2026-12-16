import { Slider as BaseSlider } from "@base-ui/react/slider";
import "./slider.css";

type State = "set" | "unset";

type SliderProperties = {
  label: string;
  value: number;
  minimum: number;
  maximum: number;
  step: number;
  state: State;
  onChange: (value: number) => void;
};

export function Slider({
  label,
  value,
  minimum,
  maximum,
  step,
  state,
  onChange,
}: SliderProperties) {
  return (
    <BaseSlider.Root
      className="slider"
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
