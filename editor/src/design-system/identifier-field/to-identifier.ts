export const toIdentifier = (text: string): string =>
  text
    .replace(/[\s-]+/g, "_")
    .replace(/[^A-Za-z0-9_]/g, "")
    .replace(/^[0-9]+/, "");
