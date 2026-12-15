export type Severity = "error" | "warning";
export interface Diagnostic {
  readonly severity: Severity;
  readonly code?: string | undefined;
  readonly message: string;
  readonly line: number;
  readonly column: number;
}

export class Diagnostics {
  readonly list: Diagnostic[] = [];
  private readonly seen = new Set<string>();

  addError(code: string | undefined, message: string, line: number, column: number): void {
    this.add("error", code, message, line, column);
  }

  addWarning(code: string | undefined, message: string, line: number, column: number): void {
    this.add("warning", code, message, line, column);
  }

  private add(
    severity: Severity,
    code: string | undefined,
    message: string,
    line: number,
    column: number,
  ): void {
    const key = `${severity}|${code}|${message}|${line}|${column}`;
    if (this.seen.has(key)) return;
    this.seen.add(key);
    this.list.push({ severity, code, message, line, column });
  }

  get hasErrors(): boolean {
    return this.list.some((diagnostic) => diagnostic.severity === "error");
  }
}
