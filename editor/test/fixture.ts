import type { MenuFile } from "../src/document/menu-file.ts";
import type { Path } from "../src/document/path.ts";

export const SWITCH_PATH: Path = ["menu", "items", 0, "items", 0];

export const SAMPLE_FILE: MenuFile = {
  name: "Rapid Pro",
  code: ["if (setting[RAPID_FIRE]) {", "}"],
  status: { parts: [{ kind: "value", source: "setting", setting: "rapid_fire" }] },
  menu: {
    title: "MENU",
    items: [
      {
        header: "Combat",
        items: [
          { switch: "Rapid fire", id: "rapid_fire" },
          { number: "Fire delay", id: "fire_delay", minimum: 0, maximum: 100, default: 50 },
        ],
      },
      {
        menu: "Aim assist",
        items: [
          { switch: "Enabled", id: "aim_assist" },
          { number: "Strength", id: "strength", minimum: 0, maximum: 10, default: 5 },
        ],
      },
    ],
  },
};
