import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { createDarkPixels } from "../pixel-field/pixels.ts";
import { PixelField } from "../pixel-field/pixel-field.tsx";
import { Bitmap, ICON_SIZE } from "./bitmap.tsx";
import { DRAW, NONE, readIconChoice, type IconValue } from "./icon-choice.ts";
import icons from "./icons.json";
import "./icon-field.css";

const ICONS: Readonly<Record<string, readonly string[]>> = icons;
const BLANK_ICON = createDarkPixels({ width: ICON_SIZE, height: ICON_SIZE });

const capitalize = (name: string) => (name[0] ?? "").toUpperCase() + name.slice(1);

type IconFieldProperties = {
  value: IconValue;
  onChange: (value: IconValue) => void;
};

export function IconField({ value, onChange }: IconFieldProperties) {
  const drawing = typeof value === "object" && value !== null ? value : null;

  const choose = (next: string) => {
    if (next === NONE) return onChange(null);
    if (next === DRAW) return onChange(drawing ?? BLANK_ICON);
    onChange(next);
  };

  return (
    <div className="icon-field">
      <RadioGroup
        className="icon-field__grid"
        aria-label="Icon"
        value={readIconChoice(value)}
        onValueChange={(next) => choose(String(next))}
      >
        <Radio.Root value={NONE} className="icon-field__option" aria-label="No icon">
          <span className="icon-field__word">None</span>
        </Radio.Root>
        {Object.entries(ICONS).map(([name, rows]) => (
          <Radio.Root
            key={name}
            value={name}
            className="icon-field__option"
            aria-label={capitalize(name)}
            title={capitalize(name)}
          >
            <Bitmap rows={rows} />
          </Radio.Root>
        ))}
        <Radio.Root
          value={DRAW}
          className="icon-field__option"
          aria-label="Draw your own"
          title="Draw your own"
        >
          <svg
            viewBox="0 0 16 16"
            className="icon-field__bitmap icon-field__bitmap--line"
            aria-hidden="true"
          >
            <path
              d="M10.5 3.5l2 2-7 7H3.5v-2z M9 5l2 2"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.25"
              strokeLinejoin="round"
            />
          </svg>
        </Radio.Root>
      </RadioGroup>
      {drawing !== null && (
        <PixelField
          label="Custom icon"
          width={ICON_SIZE}
          height={ICON_SIZE}
          rows={drawing}
          onChange={(rows) => onChange(rows ?? BLANK_ICON)}
        />
      )}
    </div>
  );
}
