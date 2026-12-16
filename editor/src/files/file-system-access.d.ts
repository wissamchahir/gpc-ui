type FilePickerType = {
  readonly description: string;
  readonly accept: Readonly<Record<string, readonly string[]>>;
};

type OpenFilePickerOptions = { readonly types: readonly FilePickerType[] };

type SaveFilePickerOptions = {
  readonly suggestedName: string;
  readonly types: readonly FilePickerType[];
};

interface Window {
  showOpenFilePicker?: (options: OpenFilePickerOptions) => Promise<FileSystemFileHandle[]>;
  showSaveFilePicker?: (options: SaveFilePickerOptions) => Promise<FileSystemFileHandle>;
}
