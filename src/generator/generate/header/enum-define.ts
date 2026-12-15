import { OPTIONS, buildEnumName } from "../../options/catalog.ts";

export const buildEnumDefineLines = (): string[] =>
  OPTIONS.flatMap((definition) =>
    definition.isTable && definition.type === "enum"
      ? definition.values.map(
          (value, index) => `define ${buildEnumName(definition, value)} = ${index};`,
        )
      : [],
  );
