export class StrippingError extends Error {
  constructor(line: number, message: string) {
    super(
      `Shrinking the script left code the compiler refuses (line ${line}: ${message}). The menu and its look are fine. Report this with the menu file.`,
    );
  }
}
