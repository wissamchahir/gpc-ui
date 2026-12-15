import type { Look } from "../options/catalog.ts";

export interface DrawingItem {
  drawing?: Look;
  screenDrawing?: Look;
  help?: string;
  items?: DrawingItem[];
  [key: string]: unknown;
}

export type MenuFile = Record<string, unknown> & {
  drawing?: Look | undefined;
  code?: string | string[];
  menu: { title: string; items: DrawingItem[] };
};
