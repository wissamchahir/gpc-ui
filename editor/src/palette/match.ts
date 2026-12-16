import type { Choice } from "./choices.ts";

export const isChoiceMatch = (choice: Choice, query: string): boolean => {
  const needle = query.trim().toLowerCase();
  return (
    choice.label.toLowerCase().includes(needle) || choice.group.toLowerCase().startsWith(needle)
  );
};
