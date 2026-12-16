export type FileType = {
  readonly description: string;
  readonly extension: string;
  readonly mediaType: string;
};

export const MENU_FILE_TYPE: FileType = {
  description: "Menu file",
  extension: ".json",
  mediaType: "application/json",
};

export const SCRIPT_FILE_TYPE: FileType = {
  description: "GPC script",
  extension: ".gpc",
  mediaType: "text/plain",
};

export const toPickerType = (type: FileType): FilePickerType => ({
  description: type.description,
  accept: { [type.mediaType]: [type.extension] },
});
