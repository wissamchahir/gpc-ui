import type { Reference } from "../reference-field/reference-field.tsx";

export type Tile = {
  readonly label?: string | undefined;
  readonly value?: string | undefined;
  readonly setting?: string | undefined;
  readonly unit?: string | undefined;
  readonly span?: number | undefined;
};

export type Source = "variable" | "setting";

const EMPTY_SOURCE = "Empty";

export const readSource = (tile: Tile): Source =>
  tile.setting === undefined ? "variable" : "setting";

export function describeSource(tile: Tile, settings: readonly Reference[]): string {
  const source = tile.setting
    ? settings.find((setting) => setting.value === tile.setting)?.label
    : tile.value;
  return `${source || EMPTY_SOURCE}${tile.unit ? ` ${tile.unit}` : ""}`;
}

export const isSourceEmpty = (tile: Tile): boolean => !(tile.setting || tile.value);
