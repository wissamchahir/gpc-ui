import { useRef, useState } from "react";
import { Button } from "../../../design-system/button/button.tsx";
import { NumberRow } from "../../../design-system/number-row/number-row.tsx";
import { PixelField } from "../../../design-system/pixel-field/pixel-field.tsx";
import { DARK, type Pixels } from "../../../design-system/pixel-field/pixels.ts";
import { SCREEN_HEIGHT, SCREEN_WIDTH } from "../../../screen/size.ts";
import { readImage } from "./read-image.ts";
import { DEFAULT_THRESHOLD, MAXIMUM_CHANNEL, thresholdImage } from "./threshold.ts";

type PictureProperties = {
  pixels: Pixels;
  onChange: (pixels: Pixels) => void;
  onImport: (pixels: Pixels) => void;
};

type Import = {
  image: ImageData;
  thresholds: ReadonlyMap<string, number>;
};

const IMPORT_FAILED = "The image could not be opened. Try a different file.";
const readKey = (pixels: Pixels) => pixels.join("\n");

export function PictureField({ pixels, onChange, onImport }: PictureProperties) {
  const input = useRef<HTMLInputElement>(null);
  const [source, setSource] = useState<Import | null>(null);
  const [hasFailed, setHasFailed] = useState(false);
  const [isReading, setIsReading] = useState(false);
  const threshold = source?.thresholds.get(readKey(pixels));

  const importImage = async (file: File) => {
    setIsReading(true);
    setHasFailed(false);
    try {
      const image = await readImage(file);
      if (!input.current) return;
      const rows = thresholdImage(image, DEFAULT_THRESHOLD);
      setSource({ image, thresholds: new Map([[readKey(rows), DEFAULT_THRESHOLD]]) });
      onImport(rows);
    } catch (error) {
      reportError(error);
      setHasFailed(true);
    } finally {
      setIsReading(false);
    }
  };

  const adjust = (value: number | null) => {
    if (!source || value === null) return;
    const rows = thresholdImage(source.image, value);
    setSource({ ...source, thresholds: new Map(source.thresholds).set(readKey(rows), value) });
    onChange(rows);
  };

  return (
    <>
      <PixelField
        label="Picture"
        width={SCREEN_WIDTH}
        height={SCREEN_HEIGHT}
        rows={pixels}
        onChange={(rows) => onChange(rows ?? [DARK])}
      />
      <input
        ref={input}
        hidden
        type="file"
        accept="image/*"
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = "";
          if (file) void importImage(file);
        }}
      />
      <Button
        shape="inline"
        tone="quiet"
        disabled={isReading}
        onClick={() => input.current?.click()}
      >
        Import image
      </Button>
      {hasFailed && (
        <p className="placement-note" role="alert">
          {IMPORT_FAILED}
        </p>
      )}
      {threshold !== undefined && (
        <NumberRow
          label="Threshold"
          description="Raise the threshold to light fewer pixels."
          minimum={1}
          maximum={MAXIMUM_CHANNEL}
          value={threshold}
          placeholder={String(DEFAULT_THRESHOLD)}
          onChange={adjust}
        />
      )}
    </>
  );
}
