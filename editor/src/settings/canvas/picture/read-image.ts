import { fitImage } from "./size.ts";

export async function readImage(file: File): Promise<ImageData> {
  const bitmap = await createImageBitmap(file);
  try {
    const { width, height } = fitImage(bitmap);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("The browser could not draw the image.");
    context.imageSmoothingQuality = "high";
    context.drawImage(bitmap, 0, 0, width, height);
    return context.getImageData(0, 0, width, height);
  } finally {
    bitmap.close();
  }
}
