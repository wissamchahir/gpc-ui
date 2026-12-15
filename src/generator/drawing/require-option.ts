import { findOption } from "../options/catalog.ts";

export function requireOption(part: string, property: string) {
  const definition = findOption(part, property);
  if (definition === undefined) throw new Error(`Unknown option ${part}.${property}`);
  return definition;
}
