import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { builders, printer } from "prettier/doc";
import type { FormatOptions } from "./format-gpc/options.ts";
import { parseSource } from "./format-gpc/parse/source.ts";
import { printEntries } from "./format-gpc/print/statements.ts";
import { printTopLevel } from "./format-gpc/print/top-level.ts";
import { readTokens } from "./format-gpc/read-tokens.ts";

const DEFAULT_FORMAT: FormatOptions = { width: 100, indent: 2 };
const CODE_UNIT_PLACEHOLDER = "\u007f";
const OUTSIDE_PRINTABLE_ASCII = /[^\u0020-\u007e]/g;

export function formatGpc(source: string, options: FormatOptions): string {
  const { tokens, hasBlankLineBefore } = readTokens(source);
  const literalCodeUnits: string[] = [];
  const declarations = parseSource({
    hasBlankLineBefore,
    tokens: tokens.map((token) => {
      if (token.kind !== "string") return token;
      const text = token.text.replace(OUTSIDE_PRINTABLE_ASCII, (codeUnit) => {
        literalCodeUnits.push(codeUnit);
        return CODE_UNIT_PLACEHOLDER;
      });
      return { ...token, text };
    }),
  });
  if (declarations.length === 0) return "";
  const { formatted } = printer.printDocToString(
    [printEntries(declarations, printTopLevel), builders.hardline],
    { printWidth: options.width, tabWidth: Math.trunc(options.indent) },
  );
  const codeUnits = literalCodeUnits.values();
  return formatted.replaceAll(CODE_UNIT_PLACEHOLDER, () => {
    const next = codeUnits.next();
    if (next.done) throw new Error("Missing string literal code unit.");
    return next.value;
  });
}

export function readFormatOptions(root: URL): FormatOptions {
  const file = new URL(".oxfmtrc.json", root);
  const settings = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {};
  return {
    width: settings.printWidth ?? DEFAULT_FORMAT.width,
    indent: settings.tabWidth ?? DEFAULT_FORMAT.indent,
  };
}

export function listTrackedScripts(root: URL): string[] {
  return execFileSync("git", ["ls-files", "-z", "--", "*.gpc"], { cwd: root, encoding: "utf8" })
    .split("\0")
    .filter((path) => path && existsSync(new URL(path, root)));
}

if (import.meta.main) {
  const root = new URL("../", import.meta.url);
  const shouldCheck = process.argv.includes("--check");
  const options = readFormatOptions(root);
  const unformatted: string[] = [];
  let hasFailed = false;
  for (const path of listTrackedScripts(root)) {
    const file = new URL(path, root);
    const source = readFileSync(file, "utf8");
    let formatted: string;
    try {
      formatted = formatGpc(source, options);
    } catch (error) {
      console.error(`${path}:${error instanceof Error ? error.message : String(error)}`);
      hasFailed = true;
      continue;
    }
    if (formatted === source) continue;
    unformatted.push(path);
    if (!shouldCheck) writeFileSync(file, formatted);
  }
  if (shouldCheck && unformatted.length) {
    console.error("These GPC files are not formatted. Run pnpm format to fix them:");
    for (const path of unformatted) console.error(`  ${path}`);
    hasFailed = true;
  }
  if (hasFailed) process.exitCode = 1;
}
