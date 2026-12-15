# Scripts

Run each script with `node scripts/<file>`.

- `pnpm check` rejects comments.
  Oxlint checks TypeScript and JavaScript.
  `check-comments.ts` checks GPC and script directives that can suppress oxlint rules.
- `format-gpc.ts` formats GPC files.
  `pnpm format` runs it, and `pnpm check` checks its formatting.
- `write/font.ts` writes `src/simulator/font.generated.ts` from the fonts in `vendor/stm32-ssd1306`.
- `write/drawing-options.ts` writes `src/generator/options/catalog.json`, the options of every look.
- `measure-function-sizes.ts` prints the estimated bytecode of each part of a script: `node scripts/measure-function-sizes.ts <file.gpc>`.
