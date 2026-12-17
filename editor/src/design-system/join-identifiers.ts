export function joinIdentifiers(
  ...identifiers: readonly (string | undefined)[]
): string | undefined {
  const present = identifiers.filter((identifier) => identifier !== undefined);
  return present.length === 0 ? undefined : present.join(" ");
}
