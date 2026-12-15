export const getLineNumber = (source: string, offset: number): number =>
  source.slice(0, offset).split("\n").length;
