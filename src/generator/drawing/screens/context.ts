import type { Path } from "../../menu/problem.ts";
import type { DrawingItem } from "../../generate/menu-file.ts";
import type { ItemModel } from "../../resolve/model.ts";
import type { Walked } from "../../resolve/walk-screens.ts";
import type { ModelScreen, ReaderState } from "../state.ts";

export interface LocatedSource {
  readonly source: DrawingItem;
  readonly path: Path;
}

export interface RowState {
  readonly items: ItemModel[];
  readonly foldOf: Map<object, number>;
  foldOver: number;
  sourceIndex: number;
  radioChoice: ItemModel | null;
  lastSource: DrawingItem;
}

export interface ScreenContext {
  readonly state: ReaderState;
  readonly walkedScreen: Walked;
  readonly screen: ModelScreen;
  readonly indent: number;
  readonly rowState: RowState;
}
