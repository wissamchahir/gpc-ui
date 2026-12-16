const UPPERCASE_WORD = /^[A-Z0-9_]+$/;

export function formatKeyLabel(key: string): string {
  const words = key.replace(/([A-Z])/g, " $1").toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export const formatOptionLabel = (option: string): string =>
  UPPERCASE_WORD.test(option) ? option : formatKeyLabel(option);
