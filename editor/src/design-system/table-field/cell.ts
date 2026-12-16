export type Cell = string | number | { readonly value: string };

export const readCell = (cell: Cell | undefined): string => {
  if (cell === undefined) return "";
  return typeof cell === "object" ? cell.value : String(cell);
};

export const isVariableCell = (cell: Cell | undefined): boolean => typeof cell === "object";

export function writeCell(text: string, isVariable: boolean): Cell {
  if (isVariable) return { value: text };
  const number = Number(text);
  return text.trim() !== "" && Number.isFinite(number) ? number : text;
}
