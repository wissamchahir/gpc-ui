import { SCREEN_HEIGHT, SCREEN_WIDTH } from "../../../screen/size.ts";

type Size = { readonly width: number; readonly height: number };

export function fitImage({ width, height }: Size): Size {
  const scale = Math.min(1, SCREEN_WIDTH / width, SCREEN_HEIGHT / height);
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}
