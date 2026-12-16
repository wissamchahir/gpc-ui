export type CanvasSize = { readonly width: number; readonly height: number };

export function fitCanvas(canvas: HTMLCanvasElement): CanvasSize {
  const ratio = devicePixelRatio;
  const width = Math.round(canvas.clientWidth * ratio);
  const height = Math.round(canvas.clientHeight * ratio);
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  return { width, height };
}
