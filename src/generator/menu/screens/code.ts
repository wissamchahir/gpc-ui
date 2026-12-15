export function readCode(given: string | string[] | undefined): string | undefined {
  return Array.isArray(given) ? given.join("\n") : given;
}
