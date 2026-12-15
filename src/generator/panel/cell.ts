export type Reading = {
  value: string;
  unit?: string;
  digits?: number;
  bar?: [number, number];
  onOff?: boolean;
};

export type PanelCell = {
  text: string;
  item: number;
  column?: number;
  reading?: Reading;
  position?: number;
  span?: number;
};
