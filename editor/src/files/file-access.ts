import { toPickerType, type FileType } from "./file-type.ts";

export type OpenedFile = {
  readonly name: string;
  readonly text: string;
  readonly handle: FileSystemFileHandle | null;
};

export type SaveRequest = {
  readonly name: string;
  readonly text: string;
  readonly type: FileType;
  readonly handle: FileSystemFileHandle | null;
};

const CANCELLED_ERROR = "AbortError";

const isCancelled = (error: unknown): boolean =>
  error instanceof DOMException && error.name === CANCELLED_ERROR;

function chooseWithInput(type: FileType): Promise<File | null> {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = `${type.extension},${type.mediaType}`;
    input.addEventListener("change", () => resolve(input.files?.[0] ?? null));
    input.addEventListener("cancel", () => resolve(null));
    input.click();
  });
}

async function openWithPicker(
  show: NonNullable<Window["showOpenFilePicker"]>,
  type: FileType,
): Promise<OpenedFile | null> {
  try {
    const [handle] = await show({ types: [toPickerType(type)] });
    if (handle === undefined) return null;
    const file = await handle.getFile();
    return { name: file.name, text: await file.text(), handle };
  } catch (error) {
    if (isCancelled(error)) return null;
    throw error;
  }
}

export async function openTextFile(type: FileType): Promise<OpenedFile | null> {
  const show = window.showOpenFilePicker;
  if (show !== undefined) return openWithPicker(show, type);
  const file = await chooseWithInput(type);
  return file === null ? null : { name: file.name, text: await file.text(), handle: null };
}

function download(request: SaveRequest): void {
  const address = URL.createObjectURL(new Blob([request.text], { type: request.type.mediaType }));
  const link = document.createElement("a");
  link.href = address;
  link.download = request.name;
  link.click();
  URL.revokeObjectURL(address);
}

async function write(handle: FileSystemFileHandle, text: string): Promise<FileSystemFileHandle> {
  const stream = await handle.createWritable();
  await stream.write(text);
  await stream.close();
  return handle;
}

export async function saveTextFile(request: SaveRequest): Promise<FileSystemFileHandle | null> {
  if (request.handle !== null) return write(request.handle, request.text);
  const show = window.showSaveFilePicker;
  if (show === undefined) {
    download(request);
    return null;
  }
  try {
    const handle = await show({ suggestedName: request.name, types: [toPickerType(request.type)] });
    return await write(handle, request.text);
  } catch (error) {
    if (isCancelled(error)) return null;
    throw error;
  }
}
