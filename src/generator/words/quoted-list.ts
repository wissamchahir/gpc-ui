const quote = (name: string) => `"${name}"`;

export function joinQuoted(names: readonly string[]): string {
  return names.map(quote).join(", ");
}

export function formatQuotedList(
  names: readonly string[],
  conjunction = "or",
  format = quote,
): string {
  const formatted = names.map(format);
  return formatted.length < 2
    ? formatted.join("")
    : `${formatted.slice(0, -1).join(", ")} ${conjunction} ${formatted[formatted.length - 1]}`;
}
