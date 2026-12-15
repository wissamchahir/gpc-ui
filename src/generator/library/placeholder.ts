import { readLibraryFile } from "./files.ts";

export type Placeholder =
  | { readonly kind: "define"; readonly name: string }
  | { readonly kind: "array"; readonly name: string }
  | { readonly kind: "variable"; readonly name: string }
  | { readonly kind: "function"; readonly name: string; readonly result?: "FALSE" | "0" };

function readParameters(library: string, name: string): string {
  const parameters = new RegExp(`\\bfunction ${name}\\(([^)]*)\\)`).exec(library)?.[1];
  if (parameters === undefined) throw new Error(`the library has no function ${name}`);
  return parameters;
}

function buildStub(stub: Placeholder, library: string): string {
  switch (stub.kind) {
    case "define":
      return `define ${stub.name} = 0;`;
    case "array":
      return `const uint8 ${stub.name}[] = {0};`;
    case "variable":
      return `int ${stub.name};`;
    case "function": {
      const body = stub.result === undefined ? "{ }" : `{ return ${stub.result}; }`;
      return `function ${stub.name}(${readParameters(library, stub.name)}) ${body}`;
    }
    default: {
      const unhandledStub: never = stub;
      return unhandledStub;
    }
  }
}

export function buildPlaceholders(file: string, placeholders: readonly Placeholder[]): string {
  const library = readLibraryFile(file);
  return placeholders.map((stub) => `${buildStub(stub, library)}\n`).join("");
}
