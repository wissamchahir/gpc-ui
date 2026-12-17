import type { Controls } from "../controls/read.ts";
import type { Setting } from "../menu/model.ts";
import type { readMenu } from "../menu/read.ts";
import type { DrawingItem, MenuFile } from "../generate/menu-file.ts";

export interface ScreenModel {
  title: string;
  parent: number;
  returnRow: number;
  first: number;
  count: number;
  look: Map<unknown, number>;
  kind: string;
  lines: string[];
  source: DrawingItem | null;
  tab: number;
}
export interface ItemModel {
  name: string;
  shape: number;
  variable: string;
  slot: number;
  when: number;
  whenHelp: string;
  floor: number;
  setting: Setting | null;
  confirm: string;
  kind: number;
  label: string;
  fullLabel: string;
  hint: string;
  minimum: number;
  maximum: number;
  step: number;
  initial: number;
  target: number;
  optionStart: number;
  action: number;
  then: number;
  look: Map<unknown, number>;
  source: DrawingItem;
  fold: number;
  depth: number;
  high: number;
  pick: Setting | null;
  graph: { samples: number; every: number } | null;
  span: number;
  decimals: number;
  unit: string;
  shouldWrap: boolean;
}
export interface SaveModel {
  hasFreeWord: boolean;
  on: "close" | "change";
  shouldLoad: boolean;
  id: number;
  settings: Setting[];
  profiles: number;
  profileNames: string[];
}

export interface ResolvedMenu {
  model: ReturnType<typeof readMenu>;
  screens: ScreenModel[];
  items: ItemModel[];
  options: string[];
  save: SaveModel | null;
  hidden: "remove" | "placeholder" | "strike" | "dimmed";
  placeholder: "arrow" | "dots" | "dash" | "blank";
  folds: { count: number; start: number };
  actions: string[];
  controls: Controls;
  file: MenuFile;
}
