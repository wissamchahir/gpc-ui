import { createBudgetLines, describeCapacity, type Budget } from "gpc-ui/simulator/budget.ts";

const PERCENT = 100;
const NUMBER_LOCALE = "en-US";
const LABELS = {
  bytecode: "Script size",
  variables: "Variables",
  stack: "Stack",
} satisfies Record<keyof Budget, string>;

export function describeScriptSize(budget: Budget) {
  const lines = createBudgetLines(budget);
  const primary = lines.reduce((current, line) =>
    line.isWarning && line.share > current.share ? line : current,
  );
  const { part, used, maximum, share, remaining, isWarning } = primary;
  return {
    label: LABELS[part],
    text: `${describeCapacity(part, remaining)} left`,
    detail: `${Math.floor(share * PERCENT)}% used`,
    exact: lines
      .map(
        (line) =>
          `${line.used.toLocaleString(NUMBER_LOCALE)} of ${describeCapacity(line.part, line.maximum)} used.`,
      )
      .join(" "),
    isDanger: isWarning,
    used,
    maximum,
  };
}
