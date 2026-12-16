import type { MenuFile } from "../src/document/menu-file.ts";

export const DASHBOARD_PATH = ["menu", "items", 1];
export const MENU_PATH = ["menu", "items", 2];

export const REFERENCE_FILE: MenuFile = {
  name: "Rapid Pro",
  menu: {
    title: "MENU",
    items: [
      { switch: "Rapid fire", id: "rapid_fire" },
      { dashboard: "Match stats", tiles: [{ label: "Kills", value: "kills" }] },
      {
        menu: "Aim assist",
        id: "aim",
        items: [
          { number: "Strength", id: "strength", minimum: 0, maximum: 10 },
          { header: "Extra" },
        ],
      },
      { dashboard: "Match stats", id: "match_stats", tiles: [{ label: "Kills", value: "kills" }] },
      { profiles: "Profiles" },
    ],
  },
};
