import type { Problem } from "../menu/problem.ts";
import type { MenuFile } from "../generate/menu-file.ts";
import type { ResolvedMenu, ItemModel, ScreenModel } from "../resolve/model.ts";

export type MenuModel = ResolvedMenu["model"];
export type ModelScreen = MenuModel["screens"][number];
export type ModelRow = ModelScreen["rows"][number];
export type ModelInfo = MenuModel["infos"][number];
export type ModelSetting = MenuModel["settings"][number];

export interface PickOwner {
  item: ItemModel;
}

export interface ReaderState {
  readonly file: MenuFile;
  readonly model: MenuModel;
  readonly problems: Problem[];
  readonly screens: ScreenModel[];
  readonly grouped: ItemModel[][];
  readonly radioOf: Map<ItemModel, ItemModel>;
  readonly options: string[];
  readonly optionStarts: Map<string, number>;
  readonly severals: Map<number, PickOwner>;
  readonly choices: Map<number, PickOwner>;
}
