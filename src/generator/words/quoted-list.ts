const quote = (name: string) => `"${name}"`;

export function joinQuoted(names: readonly string[]): string {
  return names.map(quote).join(", ");
}

export function formatQuotedList(names: readonly string[], conjunction = "or"): string {
  const quoted = names.map(quote);
  return quoted.length < 2
    ? quoted.join("")
    : `${quoted.slice(0, -1).join(", ")} ${conjunction} ${quoted[quoted.length - 1]}`;
}
