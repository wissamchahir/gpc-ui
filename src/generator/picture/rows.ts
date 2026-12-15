export const readPictureRows = (source: unknown): string[] =>
  Array.isArray(source) ? source.map(String) : [];
